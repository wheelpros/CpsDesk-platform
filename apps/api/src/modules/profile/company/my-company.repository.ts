import { Inject, Injectable } from "@nestjs/common";
import type { UpdateMyCompany } from "@cpsdesk/contracts";
import {
  clientAccounts,
  clientLogos,
  eq,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

type LogoRow = typeof clientLogos.$inferSelect;

export interface MyCompanyRecord {
  account: typeof clientAccounts.$inferSelect;
  logoSha256: string | null;
}

/** The client account a person owns, and its logo. */
@Injectable()
export class MyCompanyRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async findOwnedBy(agencyId: string, userId: string): Promise<MyCompanyRecord | null> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ account: clientAccounts, logoSha256: clientLogos.sha256 })
        .from(clientAccounts)
        .leftJoin(clientLogos, eq(clientLogos.clientAccountId, clientAccounts.id))
        .where(eq(clientAccounts.ownerUserId, userId)),
    );
    return rows[0] ?? null;
  }

  async update(
    agencyId: string,
    accountId: string,
    input: UpdateMyCompany,
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select()
        .from(clientAccounts)
        .where(eq(clientAccounts.id, accountId))
        .for("update");
      if (!before) return;
      await tx.update(clientAccounts).set(input).where(eq(clientAccounts.id, accountId));
      await recordAudit(tx, agencyId, actor, {
        action: "client.details_updated",
        targetType: "client_account",
        targetId: accountId,
        before: {
          company: before.name,
          legalName: before.legalName,
          phone: before.phone,
          whatsapp: before.whatsapp,
          website: before.website,
          description: before.description,
        },
        after: {
          company: input.name,
          legalName: input.legalName === undefined ? before.legalName : input.legalName,
          phone: input.phone === undefined ? before.phone : input.phone,
          whatsapp: input.whatsapp === undefined ? before.whatsapp : input.whatsapp,
          website: input.website,
          description: input.description,
        },
      });
    });
  }

  async saveLogo(
    agencyId: string,
    accountId: string,
    logo: Pick<LogoRow, "content" | "contentType" | "sha256">,
    actor: Actor,
  ): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      await tx
        .insert(clientLogos)
        .values({ agencyId, clientAccountId: accountId, ...logo })
        .onConflictDoUpdate({
          target: [clientLogos.agencyId, clientLogos.clientAccountId],
          set: { ...logo, updatedAt: new Date() },
        });
      await recordAudit(tx, agencyId, actor, {
        action: "client.logo_changed",
        targetType: "client_account",
        targetId: accountId,
        after: { sha256: logo.sha256 },
      });
    });
  }

  async removeLogo(agencyId: string, accountId: string, actor: Actor): Promise<void> {
    await withTenant(this.db, agencyId, async (tx) => {
      const removed = await tx
        .delete(clientLogos)
        .where(eq(clientLogos.clientAccountId, accountId))
        .returning({ sha256: clientLogos.sha256 });
      if (!removed.length) return;
      await recordAudit(tx, agencyId, actor, {
        action: "client.logo_removed",
        targetType: "client_account",
        targetId: accountId,
      });
    });
  }
}
