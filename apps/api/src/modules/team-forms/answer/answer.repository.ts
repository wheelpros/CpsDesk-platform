import { BadRequestException, ConflictException, Inject, Injectable } from "@nestjs/common";
import type { TeamSubmission } from "@cpsdesk/contracts";
import {
  and,
  eq,
  inArray,
  isNotNull,
  recordAudit,
  teamForms,
  teamAnswers,
  teamQuestions,
  teamRecipients,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { notFound } from "../../../core/http/not-found";
import { checkAnswers } from "../../forms/form-rules";
import { questionsOf } from "../team.repository";

interface Destination {
  formId: string;
  userId: string;
}
type FileInfo = Pick<
  typeof teamAnswers.$inferInsert,
  "storageKey" | "name" | "contentType" | "sizeBytes" | "sha256"
>;
const own = ({ formId, userId }: Destination) =>
  and(eq(teamAnswers.formId, formId), eq(teamAnswers.userId, userId));

// Closing takes an exclusive form lock. Different recipients can still answer in parallel.
async function lockRecipient(tx: TenantTx, { formId, userId }: Destination) {
  const [form] = await tx
    .select({ closed: teamForms.closed })
    .from(teamForms)
    .where(eq(teamForms.id, formId))
    .for("share");
  const [recipient] = await tx
    .select()
    .from(teamRecipients)
    .where(and(eq(teamRecipients.formId, formId), eq(teamRecipients.userId, userId)))
    .for("update");
  if (!form || !recipient) throw notFound();
  if (form.closed || recipient.submittedAt)
    throw new ConflictException("No longer accepting answers");
  return recipient.id;
}

async function checkQuestion(tx: TenantTx, at: Destination, questionId: string) {
  await lockRecipient(tx, at);
  const [question] = await tx
    .select({ id: teamQuestions.id })
    .from(teamQuestions)
    .where(
      and(
        eq(teamQuestions.formId, at.formId),
        eq(teamQuestions.id, questionId),
        eq(teamQuestions.type, "file"),
      ),
    );
  if (!question) throw notFound();
}

@Injectable()
export class AnswerRepository {
  constructor(@Inject(DB) private readonly db: Db) {}
  check(agencyId: string, at: Destination, questionId: string) {
    return withTenant(this.db, agencyId, (tx) => checkQuestion(tx, at, questionId));
  }
  replace(agencyId: string, at: Destination, questionId: string, file: FileInfo) {
    return withTenant(this.db, agencyId, async (tx) => {
      await checkQuestion(tx, at, questionId);
      const [old] = await tx
        .delete(teamAnswers)
        .where(and(own(at), eq(teamAnswers.questionId, questionId)))
        .returning({ key: teamAnswers.storageKey });
      const [row] = await tx
        .insert(teamAnswers)
        .values({ agencyId, ...at, questionId, ...file })
        .returning({ id: teamAnswers.id });
      return { id: row!.id, replaced: old?.key };
    });
  }
  submit(agencyId: string, at: Destination, input: TeamSubmission, actor: Actor) {
    return withTenant(this.db, agencyId, async (tx) => {
      const recipientId = await lockRecipient(tx, at);
      const checked = checkAnswers(await questionsOf(tx, at.formId), input.answers);
      if ("problem" in checked) throw new BadRequestException("Invalid answer");
      const staged = await tx
        .select()
        .from(teamAnswers)
        .where(and(own(at), isNotNull(teamAnswers.storageKey)));
      const kept = new Map(checked.files.map((f) => [f.questionId, f.fileId]));
      for (const file of checked.files) {
        if (!staged.some((row) => row.id === file.fileId && row.questionId === file.questionId))
          throw notFound();
      }
      const unused = staged.filter((row) => !kept.has(row.questionId));
      if (unused.length) {
        await tx.delete(teamAnswers).where(
          inArray(
            teamAnswers.id,
            unused.map((f) => f.id),
          ),
        );
      }
      if (checked.typed.length)
        await tx
          .insert(teamAnswers)
          .values(checked.typed.map((answer) => ({ agencyId, ...at, ...answer })));
      await tx
        .update(teamRecipients)
        .set({ submittedAt: new Date() })
        .where(eq(teamRecipients.id, recipientId));
      await recordAudit(tx, agencyId, actor, {
        action: "team_form.answered",
        targetType: "team_form",
        targetId: at.formId,
      });
      return unused.map((f) => f.storageKey!);
    });
  }
}
