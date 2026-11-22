import { Inject, Injectable } from "@nestjs/common";
import { agencyLogos, and, eq, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";

export type LogoVariant = (typeof agencyLogos.$inferSelect)["variant"];
export type LogoRow = typeof agencyLogos.$inferSelect;

/** The agency's own branding rows. */
@Injectable()
export class AgencyRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Content hash per variant the agency has uploaded, without the bytes. */
  async logoHashes(agencyId: string): Promise<Partial<Record<LogoVariant, string>>> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx.select({ variant: agencyLogos.variant, sha256: agencyLogos.sha256 }).from(agencyLogos),
    );
    return Object.fromEntries(rows.map((row) => [row.variant, row.sha256]));
  }

  async findLogo(agencyId: string, variant: LogoVariant): Promise<LogoRow | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(agencyLogos)
        .where(and(eq(agencyLogos.agencyId, agencyId), eq(agencyLogos.variant, variant))),
    );
    return rows[0] ?? null;
  }
}
