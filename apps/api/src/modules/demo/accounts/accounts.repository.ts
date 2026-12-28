import { Inject, Injectable } from "@nestjs/common";
import { and, eq, users, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";

/** The agency's active accounts, for the demo switcher. Scoped to one agency. */
@Injectable()
export class DemoAccountsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  activeAccounts(agencyId: string): Promise<UserRow[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx.select().from(users).where(eq(users.status, "active")),
    );
  }

  async findActive(agencyId: string, userId: string): Promise<UserRow | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(users)
        .where(and(eq(users.id, userId), eq(users.status, "active"))),
    );
    return rows[0] ?? null;
  }
}
