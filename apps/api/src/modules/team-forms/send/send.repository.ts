import { ConflictException, Inject, Injectable } from "@nestjs/common";
import type { SendTeamForm } from "@cpsdesk/contracts";
import {
  and,
  asc,
  eq,
  ne,
  inArray,
  isNull,
  teamAnswers,
  recordAudit,
  teamForms,
  teamQuestions,
  teamRecipients,
  users,
  withTenant,
  type Db,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { notFound } from "../../../core/http/not-found";
import { staffStatusIs } from "../../settings/staff/staff-status";
import type { TeamViewer } from "../team-viewer";

async function sentEarlier(tx: TenantTx, senderId: string, idempotencyKey: string) {
  const [form] = await tx
    .select({ id: teamForms.id })
    .from(teamForms)
    .where(and(eq(teamForms.senderId, senderId), eq(teamForms.idempotencyKey, idempotencyKey)));
  return form;
}

function colleagues(tx: TenantTx, senderId: string) {
  return tx
    .select({ id: users.id, name: users.name, role: users.role })
    .from(users)
    .where(and(eq(users.kind, "staff"), staffStatusIs("active"), ne(users.id, senderId)))
    .orderBy(asc(users.name), asc(users.id));
}

async function chosen(tx: TenantTx, senderId: string, audience: SendTeamForm["audience"]) {
  const picked = new Set(audience.userIds);
  const people = (await colleagues(tx, senderId)).filter(
    (p) => audience.everyone || picked.has(p.id) || (p.role && audience.roles.includes(p.role)),
  );
  const ids = new Set(people.map((p) => p.id));
  if (audience.userIds.some((id) => !ids.has(id))) throw notFound();
  if (!people.length) throw new ConflictException("No recipients");
  return people;
}

@Injectable()
export class SendRepository {
  constructor(@Inject(DB) private readonly db: Db) {}
  options(agencyId: string, senderId: string) {
    return withTenant(this.db, agencyId, (tx) => colleagues(tx, senderId));
  }
  recipients(agencyId: string, senderId: string, audience: SendTeamForm["audience"]) {
    return withTenant(this.db, agencyId, (tx) => chosen(tx, senderId, audience));
  }
  send(agencyId: string, senderId: string, input: SendTeamForm, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const { audience, title, description, dueDate, idempotencyKey } = input;
      // Before the audience is resolved: the team may have changed since the first send.
      const earlier = idempotencyKey && (await sentEarlier(tx, senderId, idempotencyKey));
      if (earlier) return { id: earlier.id, recipientIds: [] };
      const recipients = await chosen(tx, senderId, audience);
      const [form] = await tx
        .insert(teamForms)
        .values({ agencyId, senderId, title, description, dueDate, idempotencyKey })
        .onConflictDoNothing()
        .returning({ id: teamForms.id });
      if (!form) {
        const racing = await sentEarlier(tx, senderId, idempotencyKey!);
        return { id: racing!.id, recipientIds: [] };
      }
      const formId = form.id;
      const questions = input.sections.flatMap(({ questions, title }, section) =>
        questions.map(({ type, prompt, single, required, options }) => ({
          type,
          prompt,
          single,
          required,
          options,
          section,
          sectionTitle: title,
        })),
      );
      await tx
        .insert(teamQuestions)
        .values(questions.map((q, position) => ({ ...q, position, agencyId, formId })));
      await tx
        .insert(teamRecipients)
        .values(recipients.map(({ id: userId }) => ({ agencyId, formId, userId })));
      await recordAudit(tx, agencyId, actor, {
        action: "team_form.sent",
        targetType: "team_form",
        targetId: formId,
      });
      return { id: formId, recipientIds: recipients.map((p) => p.id) };
    });
  }
  state(agencyId: string, viewer: TeamViewer, id: string, closed: boolean, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const [row] = await tx
        .select()
        .from(teamForms)
        .where(
          and(
            eq(teamForms.id, id),
            viewer.director ? undefined : eq(teamForms.senderId, viewer.id),
          ),
        )
        .for("update");
      if (!row) throw notFound();
      if (row.closed === closed) return [];
      await tx.update(teamForms).set({ closed }).where(eq(teamForms.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: closed ? "team_form.closed" : "team_form.reopened",
        targetType: "team_form",
        targetId: id,
      });
      if (!closed) return [];
      // The exclusive lock prevents new uploads or submissions during cleanup.
      const pending = tx
        .select({ userId: teamRecipients.userId })
        .from(teamRecipients)
        .where(and(eq(teamRecipients.formId, id), isNull(teamRecipients.submittedAt)));
      const unused = await tx
        .delete(teamAnswers)
        .where(and(eq(teamAnswers.formId, id), inArray(teamAnswers.userId, pending)))
        .returning({ key: teamAnswers.storageKey });
      return unused.flatMap(({ key }) => (key ? [key] : []));
    });
  }
}
