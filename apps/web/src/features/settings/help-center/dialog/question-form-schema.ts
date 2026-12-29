import {
  HELP_ANSWER_HTML_MAX_LENGTH,
  HELP_ANSWER_TEXT_MAX_LENGTH,
  HELP_QUESTION_MAX_LENGTH,
  type HelpQuestion,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { richTextLength } from "@/features/work-form/model/rules";

/** A question as it is written, with the reader's own messages. */
export const questionForm = z.object({
  question: z
    .string()
    .trim()
    .min(1, "helpCenter.write.questionRequired")
    .max(HELP_QUESTION_MAX_LENGTH, "shared.tooLong"),
  answer: z
    .string()
    .max(HELP_ANSWER_HTML_MAX_LENGTH, "shared.tooLong")
    .refine((html) => richTextLength(html) > 0, "helpCenter.write.answerRequired")
    .refine((html) => richTextLength(html) <= HELP_ANSWER_TEXT_MAX_LENGTH, "shared.tooLong"),
  hidden: z.boolean(),
});
export type QuestionForm = z.infer<typeof questionForm>;

export const questionFormValues = (question: HelpQuestion | null): QuestionForm => ({
  question: question?.question ?? "",
  answer: question?.answer ?? "",
  hidden: question?.hidden ?? false,
});
