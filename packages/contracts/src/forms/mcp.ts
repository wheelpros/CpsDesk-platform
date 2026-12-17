import { readPageOf, recordInput } from "../mcp/paging";
import { searchInput } from "../mcp/staff";
import {
  formSummarySchema,
  formStatusSchema,
  formDetailSchema,
  formQuestionSchema,
  formResponseSchema,
  formAnswerSchema,
} from "./replies";
export const formListInput = searchInput.extend({ clientId: recordInput.shape.id.optional() });
export const formFilterInput = formListInput.extend({ status: formStatusSchema.optional() });
const summary = formSummarySchema.pick({
  id: true,
  title: true,
  status: true,
  client: true,
  author: true,
  questionCount: true,
  since: true,
});
export const formListOutput = readPageOf(summary);
export const formOutput = summary.extend({
  description: formDetailSchema.shape.description,
  questions: readPageOf(formQuestionSchema),
});
export const responseOutput = formResponseSchema
  .pick({ submittedAt: true, submittedBy: true })
  .extend({
    answers: readPageOf(formAnswerSchema.pick({ questionId: true, text: true, choices: true })),
  });
