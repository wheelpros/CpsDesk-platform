import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  clientAccounts,
  clientStaff,
  eq,
  inArray,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

export interface TeamClient {
  id: string;
  name: string;
}

/** The clients whose team someone is on, and giving their places to someone else. */
@Injectable()
export class ClientWorkRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async clientsOf(agencyId: string, userId: string): Promise<TeamClient[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id, name: clientAccounts.name })
        .from(clientAccounts)
        .where(inArray(clientAccounts.id, teamsOf(tx, userId)))
        .orderBy(asc(sql`lower(${clientAccounts.name})`), asc(clientAccounts.id)),
    );
  }

  /** Answers the clients the newcomer joined; those they were already on aren't among them. */
  async replace(agencyId: string, from: string, to: string, actor: Actor): Promise<TeamClient[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      // The accounts first and in order, as every change to a team's sole role locks them.
      const clients = await tx
        .select({ id: clientAccounts.id, name: clientAccounts.name })
        .from(clientAccounts)
        .where(inArray(clientAccounts.id, teamsOf(tx, from)))
        .orderBy(asc(clientAccounts.id))
        .for("update");
      if (!clients.length) return [];
      const ids = clients.map((client) => client.id);
      await tx
        .delete(clientStaff)
        .where(and(eq(clientStaff.userId, from), inArray(clientStaff.clientAccountId, ids)));
      const added = await tx
        .insert(clientStaff)
        .values(
          ids.map((clientAccountId) => ({
            agencyId,
            clientAccountId,
            userId: to,
            addedBy: actor.userId,
          })),
        )
        .onConflictDoNothing()
        .returning({ clientId: clientStaff.clientAccountId });
      const joined = new Set(added.map((row) => row.clientId));
      for (const id of ids) {
        const target = { targetType: "client_account", targetId: id } as const;
        await recordAudit(tx, agencyId, actor, {
          ...target,
          action: "client.staff_removed",
          before: { userId: from },
          after: { replacedBy: to },
        });
        if (!joined.has(id)) continue;
        await recordAudit(tx, agencyId, actor, {
          ...target,
          action: "client.staff_added",
          after: { userId: to },
        });
      }
      return clients.filter((client) => joined.has(client.id));
    });
  }
}

const teamsOf = (tx: TenantTx, userId: string) =>
  tx
    .select({ id: clientStaff.clientAccountId })
    .from(clientStaff)
    .where(eq(clientStaff.userId, userId));
