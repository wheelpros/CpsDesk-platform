import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { helpArticleSchema, helpQuestionSchema } from "../../help-center/replies";
import { MAX_HELP_QUESTIONS } from "../../help-center/limits";
import { saveHelpQuestionSchema } from "../../help-center/requests";
import { readPage, readPageOf, recordId } from "../paging";

export const helpCenterReads = {
  list_help_questions: "help_center:read",
  get_help_question: "help_center:read",
} as const satisfies Record<string, AccessScope>;
export const helpCenterChanges = {
  add_help_question: "help_center:write",
  update_help_question: "help_center:write",
  reorder_help_questions: "help_center:write",
  remove_help_question: "help_center:write",
} as const satisfies Record<string, AccessScope>;

const target = z.strictObject({ id: recordId });

/** Without the answers, which can be too long to send ten at a time. */
export const helpQuestionsInput = z.strictObject({ page: readPage });
export const helpQuestionsOutput = readPageOf(helpQuestionSchema.omit({ answer: true }));
export const helpQuestionInput = target;
export const helpQuestionOutput = helpQuestionSchema;

/** What a client reads: the questions with the ways to reach the agency, then one answer. */
export const myHelpCenterInput = z.strictObject({ page: readPage });
export const myHelpCenterOutput = z.strictObject({
  questions: readPageOf(helpArticleSchema.omit({ answer: true })),
  contact: z.strictObject({ email: z.string().nullable(), whatsapp: z.string().nullable() }),
});
export const myHelpAnswerInput = target;
export const myHelpAnswerOutput = helpArticleSchema;

const { hidden } = saveHelpQuestionSchema.shape;
export const helpCenterChangeInputs = {
  add_help_question: saveHelpQuestionSchema
    .extend({ hidden: hidden.default(false).describe("Hidden questions aren't shown to clients.") })
    .strict(),
  update_help_question: saveHelpQuestionSchema.partial().extend({ id: recordId }).strict(),
  reorder_help_questions: z.strictObject({
    ids: z
      .array(recordId)
      .min(1)
      .max(MAX_HELP_QUESTIONS)
      .describe("Every question's ID, in the new order."),
  }),
  remove_help_question: target,
} satisfies Record<keyof typeof helpCenterChanges, z.ZodObject>;
