import { Inject, Injectable } from "@nestjs/common";
import type { SubmitForm } from "@cpsdesk/contracts";
import {
  and,
  eq,
  formAnswerFiles,
  formAnswers,
  formDrafts,
  formResponses,
  forms,
  inArray,
  isNull,
  recordAudit,
  withTenant,
  type Actor,
  type Db,
  type TenantTx,
} from "@cpsdesk/db";
import { DB } from "../../../core/database/database.module";
import { checkAnswers, type AnswerProblem, type CheckedAnswers } from "../form-rules";
import { questionsOf, toQuestion } from "../form-structure.repository";
import type { ClientFormsViewer } from "../forms-viewer";
import { releasedTo } from "./my-forms.repository";

export type SubmitOutcome =
  | { kind: "sent"; unusedKeys: string[] }
  | { kind: "gone" }
  | { kind: "changed" }
  | { kind: "answered"; by: string }
  | { kind: "problem"; problem: AnswerProblem };

/** Takes a company's one answer to a form. */
@Injectable()
export class SubmissionsRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** The form stays locked throughout, so of two people sending at once the second finds it taken. */
  async submit(
    agencyId: string,
    viewer: ClientFormsViewer,
    id: string,
    input: SubmitForm,
    actor: Actor,
  ): Promise<SubmitOutcome> {
    return withTenant(this.db, agencyId, async (tx): Promise<SubmitOutcome> => {
      const [form] = await tx
        .select()
        .from(forms)
        .where(and(eq(forms.id, id), releasedTo(viewer)))
        .for("update");
      if (!form) return { kind: "gone" };
      if (form.status === "completed") {
        return { kind: "answered", by: await senderOf(tx, id) };
      }
      if (form.version !== input.version) return { kind: "changed" };

      const questions = (await questionsOf(tx, id)).map(toQuestion);
      const checked = checkAnswers(questions, input.answers);
      if ("problem" in checked) return { kind: "problem", problem: checked };
      const foreign = await notWaitingFor(tx, viewer, checked.files);
      if (foreign) return { kind: "problem", problem: { questionId: foreign, problem: "invalid" } };

      await this.store(tx, agencyId, viewer, id, checked);
      const unusedKeys = await clearUnsent(tx, id);
      await tx
        .update(forms)
        .set({ status: "completed", statusSince: new Date(), version: form.version + 1 })
        .where(eq(forms.id, id));
      await recordAudit(tx, agencyId, actor, {
        action: "form.answered",
        targetType: "form",
        targetId: id,
        after: { answers: checked.typed.length, files: checked.files.length },
      });
      return { kind: "sent", unusedKeys };
    });
  }

  private async store(
    tx: TenantTx,
    agencyId: string,
    viewer: ClientFormsViewer,
    formId: string,
    { typed, files }: CheckedAnswers,
  ): Promise<void> {
    const [response] = await tx
      .insert(formResponses)
      .values({
        agencyId,
        formId,
        submittedByUserId: viewer.id,
        submittedByName: viewer.name,
      })
      .returning({ id: formResponses.id });
    const responseId = response!.id;
    if (typed.length) {
      await tx
        .insert(formAnswers)
        .values(typed.map((answer) => ({ ...answer, agencyId, responseId })));
    }
    if (files.length) {
      const ids = files.map((file) => file.fileId);
      await tx.update(formAnswerFiles).set({ responseId }).where(inArray(formAnswerFiles.id, ids));
    }
  }
}

/** The first named file that isn't the viewer's own upload waiting for that question. */
async function notWaitingFor(
  tx: TenantTx,
  viewer: ClientFormsViewer,
  files: CheckedAnswers["files"],
): Promise<string | null> {
  for (const { questionId, fileId } of files) {
    const [file] = await tx
      .select({ id: formAnswerFiles.id })
      .from(formAnswerFiles)
      .where(
        and(
          eq(formAnswerFiles.id, fileId),
          eq(formAnswerFiles.questionId, questionId),
          eq(formAnswerFiles.uploadedByUserId, viewer.id),
          isNull(formAnswerFiles.responseId),
        ),
      );
    if (!file) return questionId;
  }
  return null;
}

/** Everyone's drafts, and uploads that weren't part of what was sent. */
async function clearUnsent(tx: TenantTx, formId: string): Promise<string[]> {
  await tx.delete(formDrafts).where(eq(formDrafts.formId, formId));
  const files = await tx
    .delete(formAnswerFiles)
    .where(and(eq(formAnswerFiles.formId, formId), isNull(formAnswerFiles.responseId)))
    .returning({ key: formAnswerFiles.storageKey });
  return files.map((file) => file.key);
}

async function senderOf(tx: TenantTx, formId: string): Promise<string> {
  const [response] = await tx
    .select({ name: formResponses.submittedByName })
    .from(formResponses)
    .where(eq(formResponses.formId, formId));
  return response?.name ?? "";
}
