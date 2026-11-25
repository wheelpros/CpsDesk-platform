import { Inject, Injectable } from "@nestjs/common";
import {
  FORM_CARD_QUESTIONS,
  PAGE_SIZE,
  type ClientFormStatus,
  type MyForm,
  type MyFormsQuery,
  type MyFormSummary,
  type SaveDraft,
} from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  desc,
  eq,
  formDrafts,
  forms,
  ilike,
  inArray,
  ne,
  sql,
  users,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { cardQuestions } from "../build/forms.repository";
import { sectionsOf } from "../form-structure.repository";
import type { ClientFormsViewer } from "../forms-viewer";
import { responseOf } from "../responses/form-responses.repository";

type FormRow = typeof forms.$inferSelect;

const STATUS_OF: Record<ClientFormStatus, FormRow["status"]> = {
  waiting: "with_client",
  answered: "completed",
};
const clientStatus = (status: FormRow["status"]): ClientFormStatus =>
  status === "completed" ? "answered" : "waiting";

/** Released to the viewer's company. In review, returned and withdrawn forms never are. */
export const releasedTo = (viewer: ClientFormsViewer): SQL =>
  and(
    eq(forms.clientAccountId, viewer.clientAccountId),
    inArray(forms.status, ["with_client", "completed"]),
  )!;

/** Forms as their client sees them. Every query runs inside the agency's transaction. */
@Injectable()
export class MyFormsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(agencyId: string, viewer: ClientFormsViewer, query: MyFormsQuery) {
    const found = and(
      releasedTo(viewer),
      query.q ? ilike(forms.title, containsPattern(query.q)) : undefined,
    );
    const where = and(found, query.status ? eq(forms.status, STATUS_OF[query.status]) : undefined);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await tx
        .select()
        .from(forms)
        .where(where)
        // Waiting first, oldest at the top; then answered, newest at the top.
        .orderBy(
          desc(sql`${forms.status} = 'with_client'`),
          sql`case when ${forms.status} = 'completed' then ${forms.statusSince} end desc`,
          asc(forms.statusSince),
          asc(forms.id),
        )
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const byStatus = await tx
        .select({ status: forms.status, n: count() })
        .from(forms)
        .where(found)
        .groupBy(forms.status);
      const countOf = (status: ClientFormStatus) =>
        byStatus.find((row) => row.status === STATUS_OF[status])?.n ?? 0;
      const counts = { waiting: countOf("waiting"), answered: countOf("answered") };
      const total = query.status ? counts[query.status] : counts.waiting + counts.answered;
      return { items: await summariesOf(tx, viewer, rows), total, counts };
    });
  }

  async find(agencyId: string, viewer: ClientFormsViewer, id: string): Promise<MyForm | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [form] = await tx
        .select()
        .from(forms)
        .where(and(eq(forms.id, id), releasedTo(viewer)));
      if (!form) return null;
      const [summary] = await summariesOf(tx, viewer, [form]);
      const drafts = await draftsOf(tx, viewer, [id]);
      return {
        ...summary!,
        description: form.description,
        version: form.version,
        sections: await sectionsOf(tx, id),
        draft: drafts.get(id) ?? {},
        startedBy: await teammatesWhoStarted(tx, viewer, id),
        response: await responseOf(tx, id, (fileId) => `/api/me/forms/${id}/files/${fileId}`),
      };
    });
  }

  /** Whether the form was still waiting, so there was something to save. */
  async saveDraft(
    agencyId: string,
    viewer: ClientFormsViewer,
    id: string,
    { answers }: SaveDraft,
  ): Promise<boolean> {
    return withTenant(this.db, agencyId, async (tx) => {
      const [form] = await tx
        .select({ id: forms.id })
        .from(forms)
        .where(and(eq(forms.id, id), releasedTo(viewer), eq(forms.status, "with_client")))
        .for("share");
      if (!form) return false;
      await tx
        .insert(formDrafts)
        .values({ agencyId, formId: id, userId: viewer.id, answers })
        .onConflictDoUpdate({
          target: [formDrafts.agencyId, formDrafts.formId, formDrafts.userId],
          set: { answers, updatedAt: new Date() },
        });
      return true;
    });
  }
}

async function summariesOf(
  tx: TenantTx,
  viewer: ClientFormsViewer,
  rows: readonly FormRow[],
): Promise<MyFormSummary[]> {
  const ids = rows.map((form) => form.id);
  const cards = await cardQuestions(tx, ids);
  const drafts = await draftsOf(tx, viewer, ids);
  return rows.map((form) => {
    const questions = cards.get(form.id) ?? [];
    return {
      id: form.id,
      title: form.title,
      status: clientStatus(form.status),
      questionCount: questions.length,
      firstQuestions: questions.slice(0, FORM_CARD_QUESTIONS),
      since: form.statusSince.toISOString(),
      started: Object.values(drafts.get(form.id) ?? {}).filter((answer) => answer.length > 0)
        .length,
    };
  });
}

async function draftsOf(tx: TenantTx, viewer: ClientFormsViewer, formIds: readonly string[]) {
  if (!formIds.length) return new Map<string, Record<string, string | string[]>>();
  const rows = await tx
    .select({ formId: formDrafts.formId, answers: formDrafts.answers })
    .from(formDrafts)
    .where(and(eq(formDrafts.userId, viewer.id), inArray(formDrafts.formId, [...formIds])));
  return new Map(rows.map((row) => [row.formId, row.answers]));
}

async function teammatesWhoStarted(
  tx: TenantTx,
  viewer: ClientFormsViewer,
  formId: string,
): Promise<string[]> {
  const rows = await tx
    .select({ name: users.name })
    .from(formDrafts)
    .innerJoin(users, eq(users.id, formDrafts.userId))
    .where(
      and(
        eq(formDrafts.formId, formId),
        ne(formDrafts.userId, viewer.id),
        sql`${formDrafts.answers} <> '{}'::jsonb`,
      ),
    )
    .orderBy(asc(users.name));
  return rows.map((row) => row.name);
}
