import { Injectable, Inject } from "@nestjs/common";
import { PAGE_SIZE } from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  eq,
  recordAudit,
  teamAnswers,
  teamForms,
  teamRecipients as recipients,
  users,
  withTenant,
  type Db,
  type TenantTx,
  type Actor,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { notFound } from "../../../core/http/not-found";
import { offsetOf, pageFrom } from "../../../core/http/paging";
import { rights, type TeamViewer } from "../team-viewer";
import { sectionsOf } from "../team.repository";
import { answersFor, submitted } from "./answers.repository";

async function access(tx: TenantTx, viewer: TeamViewer, id: string) {
  const [form] = await tx.select().from(teamForms).where(eq(teamForms.id, id));
  if (!form || !rights(viewer, form.senderId).canReadAll) throw notFound();
  return form;
}
async function responses(tx: TenantTx, id: string, page?: number) {
  const query = tx
    .select({ userId: users.id, name: users.name, submittedAt: recipients.submittedAt })
    .from(recipients)
    .innerJoin(users, eq(users.id, recipients.userId))
    .where(eq(recipients.formId, id))
    .orderBy(asc(users.name), asc(users.id));
  const rows = await (page ? query.limit(PAGE_SIZE).offset(offsetOf(page)) : query);
  const answers = await answersFor(
    tx,
    id,
    rows.filter((row) => row.submittedAt).map((row) => row.userId),
  );
  return rows.map(({ userId, name, submittedAt }) => ({
    userId,
    name,
    submittedAt: submittedAt?.toISOString() ?? null,
    answers: submittedAt ? (answers.get(userId) ?? []) : null,
  }));
}

@Injectable()
export class ResultsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}
  page(agencyId: string, viewer: TeamViewer, id: string, page: number) {
    return withTenant(this.db, agencyId, async (tx) => {
      await access(tx, viewer, id);
      const [totals] = await tx
        .select({ total: count(), submitted: count(recipients.submittedAt) })
        .from(recipients)
        .where(eq(recipients.formId, id));
      return {
        ...pageFrom(await responses(tx, id, page), totals!.total, page),
        submitted: totals!.submitted,
      };
    });
  }
  answersOf(agencyId: string, viewer: TeamViewer, id: string, userId: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      await access(tx, viewer, id);
      const [recipient] = await tx
        .select({ submittedAt: recipients.submittedAt })
        .from(recipients)
        .where(and(eq(recipients.formId, id), eq(recipients.userId, userId)));
      if (!recipient) throw notFound();
      if (!recipient.submittedAt) return null;
      return (await answersFor(tx, id, [userId])).get(userId) ?? [];
    });
  }
  export(agencyId: string, viewer: TeamViewer, id: string, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const form = await access(tx, viewer, id);
      const sections = await sectionsOf(tx, id);
      const rows = await responses(tx, id);
      await recordAudit(tx, agencyId, actor, {
        action: "team_form.exported",
        targetType: "team_form",
        targetId: id,
      });
      return { title: form.title, sections, rows };
    });
  }
  file(agencyId: string, viewer: TeamViewer, id: string, fileId: string, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select({
          senderId: teamForms.senderId,
          userId: teamAnswers.userId,
          name: teamAnswers.name,
          key: teamAnswers.storageKey,
        })
        .from(teamAnswers)
        .innerJoin(recipients, submitted)
        .innerJoin(teamForms, eq(teamForms.id, teamAnswers.formId))
        .where(and(eq(teamAnswers.formId, id), eq(teamAnswers.id, fileId)));
      if (
        !row?.key ||
        !row.name ||
        (row.userId !== viewer.id && !rights(viewer, row.senderId).canReadAll)
      )
        throw notFound();
      await recordAudit(tx, agencyId, actor, {
        action: "team_form.downloaded",
        targetType: "team_form",
        targetId: id,
      });
      return { name: row.name, key: row.key };
    });
  }
}
