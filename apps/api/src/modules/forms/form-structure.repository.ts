import type { FormSection, FormQuestion, CreateForm } from "@cpsdesk/contracts";
import {
  and,
  asc,
  eq,
  formAnswerFiles,
  formDrafts,
  formQuestions,
  formSections,
  inArray,
  sql,
  type TenantTx,
} from "@cpsdesk/db";
import { unknownQuestion } from "./form-errors";

type QuestionRow = typeof formQuestions.$inferSelect;
type SectionInput = CreateForm["sections"][number];

/* A form's sections and questions, read and written inside the caller's transaction. */

export async function sectionsOf(tx: TenantTx, formId: string): Promise<FormSection[]> {
  const sections = await tx
    .select()
    .from(formSections)
    .where(eq(formSections.formId, formId))
    .orderBy(asc(formSections.position));
  const questions = await questionsOf(tx, formId);
  const inSection = (id: string | null) =>
    questions.filter((question) => question.sectionId === id).map(toQuestion);
  if (!sections.length) return [{ title: null, questions: inSection(null) }];
  return sections.map(({ id, title }) => ({ title, questions: inSection(id) }));
}

export async function questionsOf(tx: TenantTx, formId: string): Promise<QuestionRow[]> {
  return tx
    .select()
    .from(formQuestions)
    .where(eq(formQuestions.formId, formId))
    .orderBy(asc(formQuestions.position));
}

export function toQuestion(row: QuestionRow): FormQuestion {
  const { id, type, prompt, required, options, single } = row;
  return { id, type, prompt, required, options, single };
}

/**
 * Makes the stored questions match the input. Questions keep their ids, and
 * an unfinished answer survives only while its question asks the same thing.
 * Returns the keys of waiting files that no longer have a question.
 */
export async function saveSections(
  tx: TenantTx,
  agencyId: string,
  formId: string,
  sections: readonly SectionInput[],
): Promise<string[]> {
  const before = await questionsOf(tx, formId);
  const known = new Set(before.map((row) => row.id));
  const inputs = sections.flatMap((section) => section.questions);
  if (inputs.some((question) => question.id && !known.has(question.id))) throw unknownQuestion();

  const outdated = before.filter((row) => !asksTheSame(row, inputs)).map((row) => row.id);
  const orphanedKeys = await dropUnsentAnswers(tx, formId, outdated);
  const kept = new Set(inputs.map((question) => question.id));
  const removed = before.filter((row) => !kept.has(row.id)).map((row) => row.id);
  if (removed.length) await tx.delete(formQuestions).where(inArray(formQuestions.id, removed));
  await replaceSections(tx, agencyId, formId, sections);
  return orphanedKeys;
}

function asksTheSame(row: QuestionRow, inputs: readonly SectionInput["questions"][number][]) {
  const input = inputs.find((question) => question.id === row.id);
  return (
    input !== undefined &&
    input.type === row.type &&
    input.single === row.single &&
    JSON.stringify(input.options) === JSON.stringify(row.options)
  );
}

async function dropUnsentAnswers(
  tx: TenantTx,
  formId: string,
  questionIds: readonly string[],
): Promise<string[]> {
  if (!questionIds.length) return [];
  await tx
    .update(formDrafts)
    .set({ answers: sql`${formDrafts.answers} - ${sql.param([...questionIds])}::text[]` })
    .where(eq(formDrafts.formId, formId));
  const files = await tx
    .delete(formAnswerFiles)
    .where(
      and(
        eq(formAnswerFiles.formId, formId),
        inArray(formAnswerFiles.questionId, [...questionIds]),
      ),
    )
    .returning({ key: formAnswerFiles.storageKey });
  return files.map((file) => file.key);
}

async function replaceSections(
  tx: TenantTx,
  agencyId: string,
  formId: string,
  sections: readonly SectionInput[],
): Promise<void> {
  await tx.update(formQuestions).set({ sectionId: null }).where(eq(formQuestions.formId, formId));
  await tx.delete(formSections).where(eq(formSections.formId, formId));
  const sectionIds = sections.length > 1 ? await addSections(tx, agencyId, formId, sections) : [];
  let position = 0;
  for (const [index, section] of sections.entries()) {
    for (const { id, ...question } of section.questions) {
      const values = { ...question, position: position++, sectionId: sectionIds[index] ?? null };
      if (id) await tx.update(formQuestions).set(values).where(eq(formQuestions.id, id));
      else await tx.insert(formQuestions).values({ ...values, agencyId, formId });
    }
  }
}

async function addSections(
  tx: TenantTx,
  agencyId: string,
  formId: string,
  sections: readonly SectionInput[],
): Promise<string[]> {
  const rows = await tx
    .insert(formSections)
    .values(
      sections.map((section, position) => ({
        agencyId,
        formId,
        position,
        title: section.title ?? "",
      })),
    )
    .returning({ id: formSections.id, position: formSections.position });
  return rows.sort((a, b) => a.position - b.position).map((row) => row.id);
}
