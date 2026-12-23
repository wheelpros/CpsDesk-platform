import type { FormActions, FormStatus, FormQuestion, SubmittedAnswer } from "@cpsdesk/contracts";
import { FORM_TEXT_MAX_LENGTH } from "@cpsdesk/contracts";
import type { StaffFormsViewer } from "./forms-viewer";

/** Before the client has answered, and not taken back. */
export const OPEN_STATUSES = ["review", "returned", "with_client"] as const satisfies FormStatus[];
const isOpen = (status: FormStatus) => (OPEN_STATUSES as readonly FormStatus[]).includes(status);

interface FormFacts {
  status: FormStatus;
  authored: boolean;
  inScope: boolean;
  responseOpen: boolean;
}

/**
 * Reading, editing and releasing are separate: a reviewer decides on every form,
 * but edits only for clients in scope. Answers are deleted by the author or the Director alone.
 */
export function actionsOn(
  form: FormFacts,
  { reviews, director }: Pick<StaffFormsViewer, "reviews" | "director">,
): FormActions {
  const owns = form.authored || reviews;
  return {
    edit: owns && form.inScope && isOpen(form.status),
    review: reviews && form.status === "review",
    withdraw: owns && isOpen(form.status),
    delete: form.status === "completed" ? form.authored || director : owns,
    sendAgain: owns,
    readResponse: form.responseOpen,
  };
}

/** A reviewer's own work is released at once; anyone else's waits for one. */
export const statusAfterSaving = (reviews: boolean): FormStatus =>
  reviews ? "with_client" : "review";

type AnswerValue = SubmittedAnswer["value"];

export interface CheckedAnswers {
  typed: { questionId: string; text: string | null; choices: string[] | null }[];
  files: { questionId: string; fileId: string }[];
}

export type AnswerProblem = { questionId: string; problem: "required" | "invalid" };

/**
 * Checks what was sent against the form's own questions: unknown questions,
 * the wrong kind of answer, choices that aren't options and missing required
 * answers are all refused. Blank answers count as skipped.
 */
export function checkAnswers(
  questions: readonly FormQuestion[],
  answers: readonly SubmittedAnswer[],
): CheckedAnswers | AnswerProblem {
  const byId = new Map(questions.map((question) => [question.id, question]));
  const checked: CheckedAnswers = { typed: [], files: [] };
  const seen = new Set<string>();
  for (const { questionId, value } of answers) {
    const question = byId.get(questionId);
    if (!question || seen.has(questionId)) return { questionId, problem: "invalid" };
    seen.add(questionId);
    if (!fits(question, value)) return { questionId, problem: "invalid" };
    addAnswer(checked, questionId, value);
  }
  const given = new Set([...checked.typed, ...checked.files].map((answer) => answer.questionId));
  const missing = questions.find((question) => question.required && !given.has(question.id));
  return missing ? { questionId: missing.id, problem: "required" } : checked;
}

function fits(question: FormQuestion, value: AnswerValue): boolean {
  if ("fileId" in value) return question.type === "file";
  if ("choices" in value)
    return question.type === "checklist" && choicesFit(question, value.choices);
  if (question.type === "paragraph") return true;
  return question.type === "text" && value.text.length <= FORM_TEXT_MAX_LENGTH;
}

function choicesFit(question: FormQuestion, choices: readonly string[]): boolean {
  const distinct = new Set(choices).size === choices.length;
  const known = choices.every((choice) => question.options.includes(choice));
  return distinct && known && (!question.single || choices.length <= 1);
}

function addAnswer(checked: CheckedAnswers, questionId: string, value: AnswerValue): void {
  if ("fileId" in value) {
    checked.files.push({ questionId, fileId: value.fileId });
  } else if ("choices" in value) {
    if (value.choices.length) {
      checked.typed.push({ questionId, text: null, choices: value.choices });
    }
  } else if (value.text.trim()) {
    checked.typed.push({ questionId, text: value.text.trim(), choices: null });
  }
}
