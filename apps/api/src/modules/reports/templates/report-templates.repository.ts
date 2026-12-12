import { Inject, Injectable } from "@nestjs/common";
import type {
  CreateReportTemplate,
  ReportTemplate,
  UpdateReportTemplate,
} from "@cpsdesk/contracts";
import {
  asc,
  eq,
  recordAudit,
  reportTemplates,
  sql,
  users,
  withTenant,
  type Actor,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";

type Outcome = "updated" | "stale" | "gone";

/** The agency's report templates, shared by everyone who may use them. */
@Injectable()
export class ReportTemplatesRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(agencyId: string): Promise<ReportTemplate[]> {
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({
          id: reportTemplates.id,
          name: reportTemplates.name,
          activities: reportTemplates.activities,
          createdBy: users.name,
          version: reportTemplates.version,
        })
        .from(reportTemplates)
        .leftJoin(users, eq(users.id, reportTemplates.createdBy))
        .orderBy(asc(sql`lower(${reportTemplates.name})`), asc(reportTemplates.id)),
    );
  }

  async create(
    agencyId: string,
    authorId: string,
    input: CreateReportTemplate,
    actor: Actor,
  ): Promise<string> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [made] = await tx
        .insert(reportTemplates)
        .values({ agencyId, createdBy: authorId, ...input })
        .returning({ id: reportTemplates.id });
      await recordAudit(tx, agencyId, actor, {
        action: "report.template_created",
        targetType: "report_template",
        targetId: made!.id,
        after: { name: input.name },
      });
      return made!.id;
    });
  }

  async update(
    agencyId: string,
    id: string,
    { version, ...values }: UpdateReportTemplate,
    actor: Actor,
  ): Promise<Outcome> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [before] = await tx
        .select()
        .from(reportTemplates)
        .where(eq(reportTemplates.id, id))
        .for("update");
      if (!before) return "gone";
      if (before.version !== version) return "stale";
      await tx
        .update(reportTemplates)
        .set({ ...values, version: version + 1, updatedAt: new Date() })
        .where(eq(reportTemplates.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "report.template_changed",
        targetType: "report_template",
        targetId: id,
        before: { name: before.name },
        after: { name: values.name },
      });
      return "updated";
    });
  }

  async delete(agencyId: string, id: string, actor: Actor): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [removed] = await tx
        .delete(reportTemplates)
        .where(eq(reportTemplates.id, id))
        .returning({ name: reportTemplates.name });
      if (!removed) return false;
      await recordAudit(tx, agencyId, actor, {
        action: "report.template_deleted",
        targetType: "report_template",
        targetId: id,
        label: removed.name,
        clientAccountId: null,
        before: { name: removed.name },
      });
      return true;
    });
  }
}
