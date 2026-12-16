import { Inject, Injectable } from "@nestjs/common";
import { clientLogos, eq, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

export type CompanyLogoRow = typeof clientLogos.$inferSelect;

/** client_logos, as the people who may see one read it. */
@Injectable()
export class CompanyLogosRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async find(agencyId: string, accountId: string): Promise<CompanyLogoRow | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx.select().from(clientLogos).where(eq(clientLogos.clientAccountId, accountId)),
    );
    return rows[0] ?? null;
  }
}
