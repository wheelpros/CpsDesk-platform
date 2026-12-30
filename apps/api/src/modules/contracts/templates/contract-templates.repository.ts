import { ConflictException, Inject, Injectable } from "@nestjs/common";
import {
  CONTRACT_TEMPLATE_LIMIT,
  type ContractTemplate,
  type SaveContractTemplate,
  type UpdateContractTemplate,
} from "@cpsdesk/contracts";
import {
  asc,
  contractTemplates,
  count,
  eq,
  recordAudit,
  sql,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { languageOf, textOf } from "../records/contract-document";

type TemplateRow = typeof contractTemplates.$inferSelect;

const templateChanged = () =>
  new ConflictException({
    code: "template_changed",
    message: "This template has changed. Reload it and try again",
  });

const tooManyTemplates = () =>
  new ConflictException({
    code: "template_limit",
    message: `An agency can keep ${CONTRACT_TEMPLATE_LIMIT} contract templates`,
  });

/** The agency's own templates. Null and false mean there is no such template. */
@Injectable()
export class ContractTemplatesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async all(agencyId: string): Promise<ContractTemplate[]> {
    const rows = await withTenant(this.db, agencyId, (tx) =>
      tx
        .select()
        .from(contractTemplates)
        .orderBy(asc(sql`lower(${contractTemplates.name})`), asc(contractTemplates.id)),
    );
    return rows.map(toTemplate);
  }

  async create(
    agencyId: string,
    { text, ...template }: SaveContractTemplate,
    actor: Actor,
  ): Promise<ContractTemplate> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [kept] = await tx.select({ n: count() }).from(contractTemplates);
      if (kept!.n >= CONTRACT_TEMPLATE_LIMIT) throw tooManyTemplates();
      const [row] = await tx
        .insert(contractTemplates)
        .values({ ...template, wording: text, agencyId })
        .returning();
      await recordAudit(tx, agencyId, actor, {
        action: "contract_template.created",
        targetType: "contract_template",
        targetId: row!.id,
        after: { name: row!.name },
      });
      return toTemplate(row!);
    });
  }

  async update(
    agencyId: string,
    id: string,
    { version, text, ...template }: UpdateContractTemplate,
    actor: Actor,
  ): Promise<ContractTemplate | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await lock(tx, id);
      if (!before) return null;
      if (before.version !== version) throw templateChanged();
      const [row] = await tx
        .update(contractTemplates)
        .set({ ...template, wording: text, version: version + 1, updatedAt: new Date() })
        .where(eq(contractTemplates.id, id))
        .returning();
      await recordAudit(tx, agencyId, actor, {
        action: "contract_template.updated",
        targetType: "contract_template",
        targetId: id,
        before: { name: before.name },
        after: { name: row!.name },
      });
      return toTemplate(row!);
    });
  }

  async delete(agencyId: string, id: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const before = await lock(tx, id);
      if (!before) return false;
      await tx.delete(contractTemplates).where(eq(contractTemplates.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "contract_template.deleted",
        targetType: "contract_template",
        targetId: id,
        label: before.name,
        before: { name: before.name },
      });
      return true;
    });
  }
}

async function lock(tx: TenantTx, id: string): Promise<TemplateRow | undefined> {
  const [row] = await tx
    .select()
    .from(contractTemplates)
    .where(eq(contractTemplates.id, id))
    .for("update");
  return row;
}

const toTemplate = (row: TemplateRow): ContractTemplate => ({
  id: row.id,
  name: row.name,
  type: row.type,
  language: languageOf(row),
  text: textOf(row),
  version: row.version,
});
