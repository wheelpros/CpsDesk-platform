import type { FormQuestionType } from "@cpsdesk/contracts";
import { AlignLeft, ListChecks, Paperclip, TextCursorInput, type LucideIcon } from "lucide-react";

export const QUESTION_ICON: Record<FormQuestionType, LucideIcon> = {
  text: TextCursorInput,
  paragraph: AlignLeft,
  file: Paperclip,
  checklist: ListChecks,
};

/** How long an answer usually takes, in seconds. */
const SECONDS: Record<FormQuestionType, number> = {
  text: 20,
  paragraph: 60,
  checklist: 15,
  file: 30,
};

/** Whole minutes the questions need, at least one. */
export function minutesFor(questions: readonly { type: FormQuestionType }[]): number {
  const seconds = questions.reduce((total, { type }) => total + SECONDS[type], 0);
  return Math.max(1, Math.ceil(seconds / 60));
}
