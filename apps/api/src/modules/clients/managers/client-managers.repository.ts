import { Inject, Injectable } from "@nestjs/common";
import {
  alias,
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
import type { ManagerChoice } from "@cpsdesk/contracts";
import { DB } from "../../../core/database/database.module";

interface Named {
  id: string;
  name: string;
}
/** A client someone works on, with its Account Manager when that is somebody else. */
export interface ManagedClient extends Named {
  manager: Named | null;
}

const other = alias(clientStaff, "other_staff");

/** Who the Account Manager is on the clients one staff member works on. */
@Injectable()
export class ClientManagersRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  clientsOf(agencyId: string, userId: string): Promise<ManagedClient[]> {
    return withTenant(this.db, agencyId, (tx) => clientsWithManager(tx, userId));
  }

  /**
   * Leaves one Account Manager on every client where the person would meet
   * another. Answers the clients nobody chose for, and then changes nothing.
   */
  async settle(
    agencyId: string,
    userId: string,
    choices: readonly ManagerChoice[],
    actor: Actor,
  ): Promise<ManagedClient[]> {
    return withTenant(this.db, agencyId, async (tx) => {
      await lockClientsOf(tx, userId);
      const conflicts = (await clientsWithManager(tx, userId)).filter((client) => client.manager);
      const keep = new Map(choices.map((choice) => [choice.clientId, choice.keep]));
      const open = conflicts.filter((client) => !keep.has(client.id));
      if (open.length) return open;
      for (const { id, manager } of conflicts) {
        const [leaves, stays] =
          keep.get(id) === "new" ? [manager!.id, userId] : [userId, manager!.id];
        await tx
          .delete(clientStaff)
          .where(and(eq(clientStaff.clientAccountId, id), eq(clientStaff.userId, leaves)));
        await recordAudit(tx, agencyId, actor, {
          action: "client.staff_removed",
          targetType: "client_account",
          targetId: id,
          before: { userId: leaves },
          after: { replacedBy: stays },
        });
      }
      return [];
    });
  }
}

/** Under these locks nobody else can put an Account Manager on the same clients. */
async function lockClientsOf(tx: TenantTx, userId: string) {
  const mine = tx
    .select({ id: clientStaff.clientAccountId })
    .from(clientStaff)
    .where(eq(clientStaff.userId, userId));
  await tx
    .select({ id: clientAccounts.id })
    .from(clientAccounts)
    .where(inArray(clientAccounts.id, mine))
    .orderBy(asc(clientAccounts.id))
    .for("update");
}

async function clientsWithManager(tx: TenantTx, userId: string): Promise<ManagedClient[]> {
  const managers = tx
    .select({ clientId: other.clientAccountId, id: users.id, name: users.name })
    .from(other)
    .innerJoin(users, eq(users.id, other.userId))
    .where(and(eq(users.role, "account_manager"), ne(users.id, userId)))
    .as("managers");
  const rows = await tx
    .select({
      id: clientAccounts.id,
      name: clientAccounts.name,
      managerId: managers.id,
      managerName: managers.name,
    })
    .from(clientStaff)
    .innerJoin(clientAccounts, eq(clientAccounts.id, clientStaff.clientAccountId))
    .leftJoin(managers, eq(managers.clientId, clientAccounts.id))
    .where(eq(clientStaff.userId, userId))
    .orderBy(asc(sql`lower(${clientAccounts.name})`), asc(clientAccounts.id));
  return rows.map(({ id, name, managerId, managerName }) => ({
    id,
    name,
    manager: managerId ? { id: managerId, name: managerName! } : null,
  }));
}
