import { Inject, Injectable } from "@nestjs/common";
import {
  FORM_CARD_QUESTIONS,
  FORM_STATUSES,
  PAGE_SIZE,
  type FormDetail,
  type FormsQuery,
  type FormStatusCounts,
  type FormSummary,
} from "@cpsdesk/contracts";
import {
  and,
  asc,
  clientAccounts,
  count,
  eq,
  formQuestions,
  forms,
  ilike,
  inArray,
  sql,
  users,
  withTenant,
  type Db,
  type SQL,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { containsPattern, offsetOf } from "../../../core/http/paging";
import { actionsOn } from "../form-rules";
import { authoredBy, clientInScope, listedFor, responseOpenTo } from "../form-scope";
import { sectionsOf } from "../form-structure.repository";
import type { StaffFormsViewer } from "../forms-viewer";
import { countsOf, longestInReview, clientsListed } from "./forms-summary.repository";

export interface NamedRow {
  id: string;
  name: string;
}

export interface FormsPageData {
  items: FormSummary[];
  total: number;
  counts: FormStatusCounts;
  longestInReview: { id: string; title: string; clientName: string; since: string } | null;
  clients: NamedRow[];
}

/** In the order of the page's sections; within one, oldest first, but newest answers first. */
const pageOrder: SQL[] = [
  sql`array_position(${sql.param([...FORM_STATUSES])}::text[], "forms"."status")`,
  sql`case when "forms"."status" = 'completed' then "forms"."status_since" end desc`,
  asc(forms.statusSince),
  asc(forms.id),
];

/** Reading forms as staff. Every query runs inside the agency's transaction. */
@Injectable()
export class FormsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async page(
    agencyId: string,
    viewer: StaffFormsViewer,
    query: FormsQuery,
    responsesOnly = false,
  ): Promise<FormsPageData> {
    const listed = responsesOnly ? responseOpenTo(viewer) : listedFor(viewer);
    const found = and(
      listed,
      query.client ? eq(forms.clientAccountId, query.client) : undefined,
      query.q ? ilike(forms.title, containsPattern(query.q)) : undefined,
    );
    // Withdrawn forms are off the page unless they are asked for.
    const status = query.status
      ? eq(forms.status, query.status)
      : sql`"forms"."status" <> 'withdrawn'`;
    const where = and(found, status);
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await rowsOf(tx, viewer)
        .where(where)
        .orderBy(...pageOrder)
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx.select({ n: count() }).from(forms).where(where);
      return {
        items: await withQuestions(tx, rows, viewer),
        total: total!.n,
        counts: await countsOf(tx, found),
        longestInReview: await longestInReview(tx, found),
        clients: await clientsListed(tx, listed),
      };
    });
  }

  /** The form, if the viewer may open it. */
  async find(agencyId: string, viewer: StaffFormsViewer, id: string): Promise<FormDetail | null> {
    return withTenant(this.db, agencyId, async (tx) => {
      const rows = await rowsOf(tx, viewer).where(and(eq(forms.id, id), listedFor(viewer)));
      const [row] = rows;
      if (!row) return null;
      const [summary] = await withQuestions(tx, rows, viewer);
      return {
        ...summary!,
        description: row.form.description,
        reviewNote: row.form.reviewNote,
        version: row.form.version,
        released: row.form.releasedAt !== null,
        sections: await sectionsOf(tx, id),
      };
    });
  }

  /** Clients the viewer may build a form for. */
  async clientsInScope(agencyId: string, viewer: StaffFormsViewer): Promise<NamedRow[]> {
    const assigned = sql`exists (select 1 from client_staff cs
      where cs.client_account_id = "client_accounts"."id" and cs.user_id = ${viewer.id})`;
    return withTenant(this.db, agencyId, (tx) =>
      tx
        .select({ id: clientAccounts.id, name: clientAccounts.name })
        .from(clientAccounts)
        .where(viewer.seesAllClients ? undefined : assigned)
        .orderBy(asc(sql`lower(${clientAccounts.name})`), asc(clientAccounts.id)),
    );
  }
}

const rowsOf = (tx: TenantTx, viewer: StaffFormsViewer) =>
  tx
    .select({
      form: forms,
      client: { id: clientAccounts.id, name: clientAccounts.name },
      author: { id: users.id, name: users.name },
      authored: authoredBy(viewer),
      inScope: clientInScope(viewer),
      responseOpen: responseOpenTo(viewer),
    })
    .from(forms)
    .innerJoin(clientAccounts, eq(clientAccounts.id, forms.clientAccountId))
    .innerJoin(users, eq(users.id, forms.authorUserId));

type FormListRow = Awaited<ReturnType<typeof rowsOf>>[number];

async function withQuestions(
  tx: TenantTx,
  rows: readonly FormListRow[],
  viewer: StaffFormsViewer,
): Promise<FormSummary[]> {
  const cards = await cardQuestions(
    tx,
    rows.map((row) => row.form.id),
  );
  return rows.map(({ form, client, author, ...facts }) => {
    const questions = cards.get(form.id) ?? [];
    return {
      id: form.id,
      title: form.title,
      status: form.status,
      client,
      author,
      questionCount: questions.length,
      firstQuestions: questions.slice(0, FORM_CARD_QUESTIONS),
      since: form.statusSince.toISOString(),
      can: actionsOn({ status: form.status, ...facts }, viewer.reviews),
    };
  });
}

type CardQuestion = FormSummary["firstQuestions"][number];

/** The questions of several forms, in order. */
export async function cardQuestions(
  tx: TenantTx,
  formIds: readonly string[],
): Promise<Map<string, CardQuestion[]>> {
  const cards = new Map<string, CardQuestion[]>();
  if (!formIds.length) return cards;
  const rows = await tx
    .select({
      formId: formQuestions.formId,
      type: formQuestions.type,
      prompt: formQuestions.prompt,
    })
    .from(formQuestions)
    .where(inArray(formQuestions.formId, [...formIds]))
    .orderBy(asc(formQuestions.position));
  for (const { formId, ...question } of rows) {
    cards.set(formId, [...(cards.get(formId) ?? []), question]);
  }
  return cards;
}
