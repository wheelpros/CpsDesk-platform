import { Inject, Injectable } from "@nestjs/common";
import type { TeamRole } from "@cpsdesk/permissions";
import {
  and,
  asc,
  clientStaff,
  eq,
  inArray,
  recordAudit,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

export interface StaffOnTeam {
  id: string;
  name: string;
  role: TeamRole;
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
        .select({ id: users.id, name: users.name, role: users.role, addedAt: clientStaff.addedAt })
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
            sql`not exists (select 1 from ${clientStaff} where ${clientStaff.clientAccountId} = ${accountId} and ${clientStaff.userId} = ${users.id})`,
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

  async add(agencyId: string, accountId: string, userId: string, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const added = await tx
        .insert(clientStaff)
        .values({ agencyId, clientAccountId: accountId, userId, addedBy: actor.userId })
        .onConflictDoNothing()
        .returning();
      if (!added.length) return;
      await recordAudit(tx, agencyId, actor, {
        action: "client.staff_added",
        targetType: "client_account",
        targetId: accountId,
        after: { userId },
      });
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
