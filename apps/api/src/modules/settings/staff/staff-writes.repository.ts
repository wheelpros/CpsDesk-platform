import { Inject, Injectable } from "@nestjs/common";
import type { AssignableStaffRole, InviteStaff, UpdateStaff } from "@cpsdesk/contracts";
import {
  and,
  departments,
  eq,
  isNull,
  isUniqueViolation,
  joinedSql,
  not,
  recordAudit,
  sessions,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { STAFF_INVITATION_DAYS } from "../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import { issueInvitation } from "../../../core/auth/account-tokens/invitation/issue-invitation.repository";
import { cancelLinks } from "../../../core/auth/account-tokens/issue-account-token.repository";
import { forgetDevices } from "../../../core/auth/devices/known-devices.repository";
import { DB } from "../../../core/database/database.module";

export type InviteOutcome =
  { kind: "invited"; id: string; token: string } | { kind: "email_taken" };

interface Editable {
  name: string;
  role: string | null;
  departmentId: string | null;
  reportsTo: string | null;
}

/** Staff changes made in Settings, each with its record in Tracking. */
@Injectable()
export class StaffWritesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async invite(agencyId: string, input: InviteStaff, actor: Actor): Promise<InviteOutcome> {
    try {
      return await withTenant(this.db, agencyId, async (tx) => {
        const [person] = await tx
          .insert(users)
          .values({ agencyId, kind: "staff", ...staffColumns(input), email: input.email })
          .returning({ id: users.id });
        const token = await issueInvitation(tx, agencyId, {
          userId: person!.id,
          createdBy: actor.userId,
          days: STAFF_INVITATION_DAYS,
        });
        await recordAudit(tx, agencyId, actor, {
          action: "staff.invited",
          targetType: "user",
          targetId: person!.id,
          after: { name: input.name, email: input.email, role: input.role },
        });
        return { kind: "invited", id: person!.id, token };
      });
    } catch (error) {
      if (isUniqueViolation(error)) return { kind: "email_taken" };
      throw error;
    }
  }

  async update(agencyId: string, id: string, input: UpdateStaff, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx.select(editable).from(users).where(eq(users.id, id)).for("update");
      await tx.update(users).set(staffColumns(input)).where(eq(users.id, id));
      const [after] = await tx.select(editable).from(users).where(eq(users.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "staff.updated",
        targetType: "user",
        targetId: id,
        ...(await changesFor(tx, before!, after!)),
      });
    });
  }

  async setActive(agencyId: string, id: string, active: boolean, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx
        .update(users)
        .set({ status: active ? "active" : "deactivated" })
        .where(eq(users.id, id));
      if (!active) await endAccess(tx, id);
      await recordAudit(tx, agencyId, actor, {
        action: active ? "staff.reactivated" : "staff.deactivated",
        targetType: "user",
        targetId: id,
      });
    });
  }

  /**
   * A fresh link; the old one stops working. Null when they have already
   * signed up or are deactivated. The row is locked, so a deactivation at the
   * same moment can't leave a working link behind.
   */
  async reissueInvitation(agencyId: string, id: string, actor: Actor): Promise<string | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [pending] = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, id), eq(users.status, "active"), not(joinedSql(users))))
        .for("update");
      if (!pending) return null;
      const token = await issueInvitation(tx, agencyId, {
        userId: id,
        createdBy: actor.userId,
        days: STAFF_INVITATION_DAYS,
      });
      await recordAudit(tx, agencyId, actor, {
        action: "staff.invite_resent",
        targetType: "user",
        targetId: id,
      });
      return token;
    });
  }
}

/**
 * Open sessions end now, not on their next request. Links already emailed and
 * trusted browsers must not work again if the person is reactivated later.
 */
async function endAccess(tx: TenantTx, userId: string): Promise<void> {
  await tx
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.userId, userId), isNull(sessions.revokedAt)));
  await cancelLinks(tx, userId);
  await forgetDevices(tx, userId);
}

const editable = {
  name: users.name,
  role: users.role,
  departmentId: users.departmentId,
  reportsTo: users.reportsTo,
};

function staffColumns(input: UpdateStaff) {
  return {
    name: input.name,
    role: input.role satisfies AssignableStaffRole,
    departmentId: input.departmentId,
    reportsTo: input.reportsToId,
  };
}

/** Only what moved; the department goes in by name, so Tracking reads it after a rename. */
async function changesFor(tx: TenantTx, before: Editable, after: Editable) {
  const shown = async (row: Editable) => ({
    name: row.name,
    role: row.role,
    department: await departmentName(tx, row.departmentId),
    reportsTo: row.reportsTo,
  });
  const [was, now] = [await shown(before), await shown(after)];
  const keys = (Object.keys(was) as (keyof typeof was)[]).filter((key) => was[key] !== now[key]);
  const pick = (row: typeof was) => Object.fromEntries(keys.map((key) => [key, row[key]]));
  return { before: pick(was), after: pick(now) };
}

async function departmentName(tx: TenantTx, id: string | null): Promise<string | null> {
  if (!id) return null;
  const [row] = await tx
    .select({ name: departments.name })
    .from(departments)
    .where(eq(departments.id, id));
  return row?.name ?? null;
}
