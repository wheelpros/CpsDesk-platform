import { Inject, Injectable } from "@nestjs/common";
import type { TeamRole } from "@cpsdesk/permissions";
import {
  and,
  asc,
  clientAccounts,
  clientStaff,
  eq,
  inArray,
  ne,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export interface StaffOnTeam {
  id: string;
  name: string;
  role: TeamRole;
  active: boolean;
  addedAt: Date;
}

export interface StaffCandidate {
  id: string;
  name: string;
  role: TeamRole;
}

/** client_staff: who works on which client. */
@Injectable()
export class ClientStaffRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async team(agencyId: string, accountId: string): Promise<StaffOnTeam[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: users.id,
          name: users.name,
          role: users.role,
          active: sql<boolean>`${users.status} = 'active'`,
          addedAt: clientStaff.addedAt,
        })
        .from(clientStaff)
        .innerJoin(users, eq(users.id, clientStaff.userId))
        .where(eq(clientStaff.clientAccountId, accountId))
        .orderBy(asc(clientStaff.addedAt), asc(users.name)),
    );
    return rows as StaffOnTeam[];
  }

  /** Active staff in these roles who aren't on the team yet. */
  async candidates(
    agencyId: string,
    accountId: string,
    roles: readonly TeamRole[],
  ): Promise<StaffCandidate[]> {
    if (!roles.length) return [];
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: users.id, name: users.name, role: users.role })
        .from(users)
        .where(
          and(
            eq(users.kind, "staff"),
            eq(users.status, "active"),
            inArray(users.role, [...roles]),
            sql`not exists (select 1 from client_staff cs where cs.client_account_id = ${accountId} and cs.user_id = "users"."id")`,
          ),
        )
        .orderBy(asc(sql`lower(${users.name})`)),
    );
    return rows as StaffCandidate[];
  }

  /** The person's role, when they are active staff; null otherwise. */
  async activeStaffRole(agencyId: string, userId: string): Promise<string | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ role: users.role })
        .from(users)
        .where(and(eq(users.id, userId), eq(users.kind, "staff"), eq(users.status, "active"))),
    );
    return rows[0]?.role ?? null;
  }

  /**
   * Puts someone on the team. With `replacing`, whoever else holds that role
   * leaves in the same transaction; the account row is locked so two
   * replacements at once can't both stay. False when they were already on it.
   */
  async add(
    agencyId: string,
    accountId: string,
    member: { userId: string; role: TeamRole; replacing: boolean },
    actor: Actor,
  ): Promise<boolean> {
    const { userId } = member;
    return withTenant(this.db, agencyId, async (tx) => {
      if (member.replacing) await releaseRole(tx, { agencyId, accountId }, member, actor);
      const added = await tx
        .insert(clientStaff)
        .values({ agencyId, clientAccountId: accountId, userId, addedBy: actor.userId })
        .onConflictDoNothing()
        .returning();
      if (!added.length) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "client.staff_added",
        targetType: "client_account",
        targetId: accountId,
        after: { userId },
      });
      return true;
    });
  }

  /** False when they weren't on the team. */
  async remove(
    agencyId: string,
    accountId: string,
    userId: string,
    actor: Actor,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const removed = await tx
        .delete(clientStaff)
        .where(and(eq(clientStaff.clientAccountId, accountId), eq(clientStaff.userId, userId)))
        .returning();
      if (!removed.length) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "client.staff_removed",
        targetType: "client_account",
        targetId: accountId,
        before: { userId },
      });
      return true;
    });
  }
}

/** Takes whoever else holds the newcomer's role off the team, under a lock on the account. */
async function releaseRole(
  tx: TenantTx,
  { agencyId, accountId }: { agencyId: string; accountId: string },
  newcomer: { userId: string; role: TeamRole },
  actor: Actor,
) {
  await tx
    .select({ id: clientAccounts.id })
    .from(clientAccounts)
    .where(eq(clientAccounts.id, accountId))
    .for("update");
  const holders = tx.select({ id: users.id }).from(users).where(eq(users.role, newcomer.role));
  const replaced = await tx
    .delete(clientStaff)
    .where(
      and(
        eq(clientStaff.clientAccountId, accountId),
        ne(clientStaff.userId, newcomer.userId),
        inArray(clientStaff.userId, holders),
      ),
    )
    .returning({ userId: clientStaff.userId });
  for (const { userId } of replaced) {
    await recordAudit(tx, agencyId, actor, {
      action: "client.staff_removed",
      targetType: "client_account",
      targetId: accountId,
      before: { userId },
      after: { replacedBy: newcomer.userId },
    });
  }
}
