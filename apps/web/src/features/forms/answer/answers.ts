import type { FormQuestion, MyForm, SaveDraft } from "@cpsdesk/contracts";

/** What a person has answered so far. A file stays in the browser until everything is sent. */
export type Answer = string | string[] | File;
export type Answers = Readonly<Record<string, Answer>>;

export function isFilled(answer: Answer | undefined): boolean {
  if (answer === undefined) return false;
  if (answer instanceof File) return true;
  return typeof answer === "string" ? answer.trim() !== "" : answer.length > 0;
}

export const isMissing = (question: FormQuestion, answers: Answers) =>
  question.required && !isFilled(answers[question.id]);

export const questionsOf = (form: Pick<MyForm, "sections">) =>
  form.sections.flatMap((section) => section.questions);

/** Answered a section at a time instead of a question at a time. */
export const isSectioned = (form: Pick<MyForm, "sections">) => form.sections.length > 1;

export const sectionIndexOf = (form: Pick<MyForm, "sections">, questionId: string) =>
  form.sections.findIndex((section) => section.questions.some(({ id }) => id === questionId));

function fits(question: FormQuestion, answer: Answer): boolean {
  if (answer instanceof File) return question.type === "file";
  if (typeof answer === "string") return question.type === "text" || question.type === "paragraph";
  return question.type === "checklist" && (!question.single || answer.length <= 1);
}

/** The answers that still belong to the form, which its author may have changed meanwhile. */
export function fitAnswers(questions: readonly FormQuestion[], answers: Answers): Answers {
  const kept: Record<string, Answer> = {};
  for (const question of questions) {
    const answer = answers[question.id];
    if (answer === undefined || !fits(question, answer)) continue;
    kept[question.id] = Array.isArray(answer)
      ? answer.filter((choice) => question.options.includes(choice))
      : answer;
  }
  return kept;
}

/** What is saved while answering: everything but the files. */
export function draftOf(answers: Answers): SaveDraft["answers"] {
  const draft: SaveDraft["answers"] = {};
  for (const [id, answer] of Object.entries(answers)) {
    if (!(answer instanceof File) && isFilled(answer)) draft[id] = answer;
  }
  return draft;
}
