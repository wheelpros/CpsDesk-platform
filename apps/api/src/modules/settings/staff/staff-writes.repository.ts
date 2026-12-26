import { Inject, Injectable } from "@nestjs/common";
import type { AssignableStaffRole, InviteStaff, StaffFields } from "@cpsdesk/contracts";
import {
  departments,
  eq,
  isUniqueViolation,
  recordAudit,
  sql,
  users,
  withTenant,
  withTenantUnit,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { STAFF_INVITATION_DAYS } from "../../../core/auth/account-tokens/invitation/invitation-lifetimes";
import { issueInvitation } from "../../../core/auth/account-tokens/invitation/issue-invitation.repository";
import { DB } from "../../../core/database/database.module";
import { managersAbove } from "./managers-above.repository";

export type InviteOutcome =
  { kind: "invited"; id: string; token: string } | { kind: "email_taken" };
export type UpdateOutcome = "saved" | "stale" | "loop";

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

  /** What run writes in every module is saved together, or not at all. */
  atomically<T>(agencyId: string, run: () => Promise<T>): Promise<T> {
    return withTenantUnit(this.db, agencyId, run);
  }

  /** Only over the version the form was opened on, and never into a reporting loop. */
  async update(
    agencyId: string,
    id: string,
    input: StaffFields,
    version: number,
    actor: Actor,
  ): Promise<UpdateOutcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      // Before the row, so two people's managers changing at once are checked one after the other.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`reports_to:${agencyId}`}, 0))`,
      );
      const [before] = await tx.select(editable).from(users).where(eq(users.id, id)).for("update");
      if (!before || before.version !== version) return "stale";
      const columns = staffColumns(input);
      const { reportsTo } = columns;
      if (reportsTo && reportsTo !== before.reportsTo) {
        if ((await managersAbove(tx, reportsTo)).concat(reportsTo).includes(id)) return "loop";
      }
      const changes = await changesFor(tx, before, columns);
      if (!changes) return "saved";
      await tx
        .update(users)
        .set({ ...columns, version: version + 1 })
        .where(eq(users.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "staff.updated",
        targetType: "user",
        targetId: id,
        ...changes,
      });
      return "saved";
    });
  }
}

const editable = {
  name: users.name,
  role: users.role,
  departmentId: users.departmentId,
  reportsTo: users.reportsTo,
  version: users.version,
};

function staffColumns(input: StaffFields) {
  return {
    name: input.name,
    role: input.role satisfies AssignableStaffRole,
    departmentId: input.departmentId,
    reportsTo: input.reportsToId,
  };
}

/** Only what moved, or null; the department goes in by name, so Tracking reads it after a rename. */
async function changesFor(tx: TenantTx, before: Editable, after: Editable) {
  const shown = async (row: Editable) => ({
    name: row.name,
    role: row.role,
    department: await departmentName(tx, row.departmentId),
    reportsTo: row.reportsTo,
  });
  const [was, now] = [await shown(before), await shown(after)];
  const keys = (Object.keys(was) as (keyof typeof was)[]).filter((key) => was[key] !== now[key]);
  if (!keys.length) return null;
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
