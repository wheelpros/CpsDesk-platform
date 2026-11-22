import { Inject, Injectable } from "@nestjs/common";
import { asc, clientAccounts, eq, recordAudit, withTenant, type Actor, type Db } from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

export type ClientAccountRow = typeof clientAccounts.$inferSelect;

/** The only code that touches client_accounts. Every query runs inside the agency's transaction. */
@Injectable()
export class ClientsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(agencyId: string): Promise<ClientAccountRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx.select().from(clientAccounts).orderBy(asc(clientAccounts.name)),
    );
  }

  async findById(agencyId: string, id: string): Promise<ClientAccountRow | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx.select().from(clientAccounts).where(eq(clientAccounts.id, id)),
    );
    return rows[0] ?? null;
  }

  async create(agencyId: string, name: string, actor: Actor): Promise<ClientAccountRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx.insert(clientAccounts).values({ agencyId, name }).returning();
      await recordAudit(tx, agencyId, actor, {
        action: "client.created",
        targetType: "client_account",
        targetId: row!.id,
        after: { name: row!.name },
      });
      return row!;
    });
  }
}
