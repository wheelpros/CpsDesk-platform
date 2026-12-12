import { Inject, Injectable } from "@nestjs/common";
import type { UpdateCompanyDetails } from "@cpsdesk/contracts";
import { agencies, eq, recordAudit, withTenant, type Actor, type Db } from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

const details = {
  name: agencies.name,
  nameAr: agencies.nameAr,
  legalName: agencies.legalName,
  websiteUrl: agencies.websiteUrl,
  supportEmail: agencies.supportEmail,
  supportWhatsapp: agencies.supportWhatsapp,
  defaultLocale: agencies.defaultLocale,
};

export type CompanyDetailsRow = UpdateCompanyDetails;

/** The agency's own row: the details the Director keeps in Settings > General. */
@Injectable()
export class CompanyRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async read(agencyId: string): Promise<CompanyDetailsRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx.select(details).from(agencies).where(eq(agencies.id, agencyId));
      return row!;
    });
  }

  async update(
    agencyId: string,
    input: UpdateCompanyDetails,
    actor: Actor,
  ): Promise<CompanyDetailsRow> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select(details)
        .from(agencies)
        .where(eq(agencies.id, agencyId))
        .for("update");
      const [after] = await tx
        .update(agencies)
        .set(input)
        .where(eq(agencies.id, agencyId))
        .returning(details);
      await recordAudit(tx, agencyId, actor, {
        action: "agency.details_changed",
        targetType: "agency",
        targetId: agencyId,
        before: changedOnly(before!, after!),
        after: changedOnly(after!, before!),
      });
      return after!;
    });
  }
}

/** Tracking shows only what moved. */
function changedOnly(row: CompanyDetailsRow, other: CompanyDetailsRow): Partial<CompanyDetailsRow> {
  return Object.fromEntries(
    Object.entries(row).filter(([key, value]) => other[key as keyof CompanyDetailsRow] !== value),
  );
}
