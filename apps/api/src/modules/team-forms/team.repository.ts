import { Inject, Injectable } from "@nestjs/common";
import { PAGE_SIZE, type FormSection, type PageQuery } from "@cpsdesk/contracts";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  isNotNull,
  isNull,
  or,
  sql,
  teamForms as forms,
  teamQuestions,
  teamRecipients as recipients,
  users,
  withTenant,
  type TenantTx,
  type Db,
} from "@cpsdesk/db";
import { DB } from "../../core/database/database.module";
import { notFound } from "../../core/http/not-found";
import { containsPattern, offsetOf, pageFrom } from "../../core/http/paging";
import { rights, type TeamViewer } from "./team-viewer";
import { answersFor } from "./results/answers.repository";

export function questionsOf(tx: TenantTx, formId: string) {
  return tx
    .select()
    .from(teamQuestions)
    .where(eq(teamQuestions.formId, formId))
    .orderBy(asc(teamQuestions.position));
}
export async function sectionsOf(tx: TenantTx, id: string) {
  const sections: FormSection[] = [];
  for (const {
    section,
    sectionTitle,
    id: questionId,
    type,
    prompt,
    options,
    single,
    required,
  } of await questionsOf(tx, id)) {
    const current = (sections[section] ??= { title: sectionTitle, questions: [] });
    current.questions.push({ id: questionId, type, prompt, options, single, required });
  }
  return sections;
}

async function namesOfAnswered(tx: TenantTx, formId: string): Promise<string[]> {
  const people = await tx
    .select({ name: users.name })
    .from(recipients)
    .innerJoin(users, eq(users.id, recipients.userId))
    .where(and(eq(recipients.formId, formId), isNotNull(recipients.submittedAt)))
    .orderBy(asc(users.name), asc(users.id));
  return people.map((person) => person.name);
}

const mine = (id: string) => and(eq(recipients.formId, forms.id), eq(recipients.userId, id));
const visible = (v: TeamViewer) =>
  v.readsAll || v.director ? undefined : or(eq(forms.senderId, v.id), isNotNull(recipients.id));
const fields = {
  form: forms,
  sender: users.name,
  recipient: recipients.id,
  submittedAt: recipients.submittedAt,
};
function list(tx: TenantTx, viewer: TeamViewer) {
  return tx
    .select(fields)
    .from(forms)
    .innerJoin(users, eq(users.id, forms.senderId))
    .leftJoin(recipients, mine(viewer.id));
}
type Row = Awaited<ReturnType<typeof list>>[number];
function summary({ form, sender, recipient, submittedAt }: Row, viewer: TeamViewer) {
  const { id, title, closed, dueDate, createdAt } = form;
  return {
    id,
    title,
    closed,
    dueDate,
    sender,
    createdAt: createdAt.toISOString(),
    answered: !!submittedAt,
    canAnswer: !!recipient && !closed && !submittedAt,
    ...rights(viewer, form.senderId),
  };
}

@Injectable()
export class TeamRepository {
  constructor(@Inject(DB) private readonly db: Db) {}
  page(agencyId: string, viewer: TeamViewer, query: PageQuery) {
    return withTenant(this.db, agencyId, async (tx) => {
      const where = and(
        visible(viewer),
        query.search ? ilike(forms.title, containsPattern(query.search)) : undefined,
      );
      const rows = await list(tx, viewer)
        .where(where)
        .orderBy(
          desc(
            sql`${recipients.id} is not null and ${recipients.submittedAt} is null and not ${forms.closed}`,
          ),
          desc(forms.createdAt),
          desc(forms.id),
        )
        .limit(PAGE_SIZE)
        .offset(offsetOf(query.page));
      const [total] = await tx
        .select({ n: count() })
        .from(forms)
        .leftJoin(recipients, mine(viewer.id))
        .where(where);
      return pageFrom(
        rows.map((row) => summary(row, viewer)),
        total!.n,
        query.page,
      );
    });
  }
  open(agencyId: string, viewer: TeamViewer, id: string) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await list(tx, viewer).where(and(eq(forms.id, id), visible(viewer)));
      if (!row) throw notFound();
      const answers = row.submittedAt
        ? ((await answersFor(tx, id, [viewer.id])).get(viewer.id) ?? [])
        : null;
      const shown = summary(row, viewer);
      return {
        ...shown,
        description: row.form.description,
        sections: await sectionsOf(tx, id),
        answers,
        answeredBy: shown.canReadAll ? await namesOfAnswered(tx, id) : null,
      };
    });
  }
  waiting(agencyId: string, userId: string, hasAccess: boolean) {
    return withTenant(this.db, agencyId, async (tx) => {
      // Keep the link to past answers and sent forms when the last pending item clears.
      if (!hasAccess) {
        const [visible] = await tx
          .select({ id: forms.id })
          .from(forms)
          .leftJoin(recipients, mine(userId))
          .where(or(eq(forms.senderId, userId), isNotNull(recipients.id)))
          .limit(1);
        if (!visible) return undefined;
      }
      const [row] = await tx
        .select({ n: count() })
        .from(forms)
        .innerJoin(recipients, mine(userId))
        .where(and(eq(forms.closed, false), isNull(recipients.submittedAt)));
      return row!.n;
    });
  }
}
