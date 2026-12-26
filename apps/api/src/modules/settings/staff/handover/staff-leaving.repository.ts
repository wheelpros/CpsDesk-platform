import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  eq,
  isNull,
  joinedSql,
  ne,
  recordAudit,
  sessions,
  users,
  withTenant,
  withTenantUnit,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { cancelLinks } from "../../../../core/auth/account-tokens/issue-account-token.repository";
import { forgetDevices } from "../../../../core/auth/devices/known-devices.repository";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { DB } from "../../../../core/database/database.module";

/** Active staff who have signed in; work isn't handed to someone who may never join. */
const canTakeOver = and(eq(users.kind, "staff"), eq(users.status, "active"), joinedSql(users));

/** Switching a staff member's access off and on. */
@Injectable()
export class StaffLeavingRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** What run writes in every module is saved together, or not at all. */
  atomically<T>(agencyId: string, run: () => Promise<T>): Promise<T> {
    return withTenantUnit(this.db, agencyId, run);
  }

  async user(agencyId: string, id: string): Promise<UserRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.id, id), eq(users.kind, "staff"))),
    );
    return row ?? null;
  }

  async successor(agencyId: string, id: string): Promise<UserRow | null> {
    const [row] = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.id, id), canTakeOver)),
    );
    return row ?? null;
  }

  async successorsTo(agencyId: string, leaverId: string) {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, name: users.name, role: users.role })
        .from(users)
        .where(and(canTakeOver, ne(users.id, leaverId)))
        .orderBy(asc(users.name), asc(users.id)),
    );
    return rows.map((row) => ({ ...row, role: row.role! }));
  }

  /** False when they already were, so a second click records nothing. */
  async setActive(
    agencyId: string,
    id: string,
    { active, handedOverTo }: { active: boolean; handedOverTo: string | null },
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [changed] = await tx
        .update(users)
        .set({ status: active ? "active" : "deactivated" })
        .where(and(eq(users.id, id), eq(users.status, active ? "deactivated" : "active")))
        .returning({ id: users.id });
      if (!changed) return false;
      if (!active) await endAccess(tx, id);
      await recordAudit(tx, agencyId, actor, {
        action: active ? "staff.reactivated" : "staff.deactivated",
        targetType: "user",
        targetId: id,
        ...(handedOverTo && { after: { handedOverTo } }),
      });
      return true;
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
