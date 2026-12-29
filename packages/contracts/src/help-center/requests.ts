import { z } from "zod";
import {
  HELP_ANSWER_HTML_MAX_LENGTH,
  HELP_QUESTION_MAX_LENGTH,
  MAX_HELP_QUESTIONS,
} from "./limits";

export const saveHelpQuestionSchema = z.object({
  question: z.string().trim().min(1).max(HELP_QUESTION_MAX_LENGTH),
  /** Rich text; the API keeps only plain formatting. */
  answer: z.string().max(HELP_ANSWER_HTML_MAX_LENGTH),
  hidden: z.boolean(),
});
export type SaveHelpQuestion = z.infer<typeof saveHelpQuestionSchema>;

/** Every question's id, in the new order. */
export const reorderHelpQuestionsSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(MAX_HELP_QUESTIONS),
});
export type ReorderHelpQuestions = z.infer<typeof reorderHelpQuestionsSchema>;
