import type { InquiryQuestion, InquiryQuestionInput } from "@cpsdesk/contracts";
import { asc, eq, inArray, inquiryQuestions, type TenantTx } from "@cpsdesk/db";
import { unknownQuestion } from "./inquiry-errors";

/* An inquiry's questions, read and written inside the caller's transaction. */

type QuestionRow = typeof inquiryQuestions.$inferSelect;

export async function questionsOf(tx: TenantTx, inquiryId: string): Promise<InquiryQuestion[]> {
  const rows = await tx
    .select()
    .from(inquiryQuestions)
    .where(eq(inquiryQuestions.inquiryId, inquiryId))
    .orderBy(asc(inquiryQuestions.position));
  return rows.map(toQuestion);
}

function toQuestion(row: QuestionRow): InquiryQuestion {
  const { id, type, prompt, required, options, single } = row;
  return { id, type, prompt, required, options, single };
}

/**
 * Makes the stored questions match the input. Kept questions keep their ids;
 * a lead's answers carry their own copy of each prompt, so nothing they sent changes.
 */
export async function saveQuestions(
  tx: TenantTx,
  agencyId: string,
  inquiryId: string,
  inputs: readonly InquiryQuestionInput[],
): Promise<void> {
  const before = await questionsOf(tx, inquiryId);
  const known = new Set(before.map((question) => question.id));
  if (inputs.some((question) => question.id && !known.has(question.id))) throw unknownQuestion();
  const kept = new Set(inputs.map((question) => question.id));
  const removed = before
    .filter((question) => !kept.has(question.id))
    .map((question) => question.id);
  if (removed.length)
    await tx.delete(inquiryQuestions).where(inArray(inquiryQuestions.id, removed));
  for (const [position, { id, ...question }] of inputs.entries()) {
    if (id)
      await tx
        .update(inquiryQuestions)
        .set({ ...question, position })
        .where(eq(inquiryQuestions.id, id));
    else await tx.insert(inquiryQuestions).values({ ...question, position, agencyId, inquiryId });
  }
}
