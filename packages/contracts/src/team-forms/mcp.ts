import { z } from "zod";
import { formAnswerSchema, formQuestionSchema } from "../forms";
import {
  FORM_OPTION_LIMIT,
  FORM_OPTION_MAX_LENGTH,
  FORM_PARAGRAPH_MAX_LENGTH,
  FORM_QUESTION_LIMIT,
} from "../forms/limits";
import { readPage, readPageOf, recordInput } from "../mcp/paging";
import { PAGE_SIZE } from "../shared/paging";
import { teamFormContent, teamFormDetail, teamFormState, teamFormSummary } from "./index";

export const teamFormInput = recordInput.extend({
  page: readPage,
  personId: recordInput.shape.id.optional(),
  peoplePage: readPage,
});
export const teamFormListOutput = readPageOf(teamFormSummary);

const answer = formAnswerSchema
  .pick({ questionId: true, text: true, choices: true })
  .extend({ hasFile: z.boolean() });
const person = z.object({
  userId: z.uuid(),
  name: z.string(),
  submittedAt: z.iso.datetime().nullable(),
});
export const teamFormOutput = teamFormSummary.extend({
  description: teamFormDetail.shape.description,
  questions: readPageOf(formQuestionSchema),
  /** To the questions on this page. Null until the person answers. */
  answers: z.array(answer).max(PAGE_SIZE).nullable(),
  /** Null for someone who may read only their own answers. */
  people: readPageOf(person).extend({ submitted: z.int().nonnegative() }).nullable(),
});

// The owning service checks IDs before lookup so unavailable records give the same refusal.
const id = z.string().max(128).describe("UUID");
const value = z.union([
  z.strictObject({ text: z.string().max(FORM_PARAGRAPH_MAX_LENGTH) }),
  z.strictObject({
    choices: z.array(z.string().max(FORM_OPTION_MAX_LENGTH)).max(FORM_OPTION_LIMIT),
  }),
]);
export const teamFormInputs = {
  send_team_form: teamFormContent,
  close_team_form: teamFormState.extend({ id }),
  answer_team_form: z.strictObject({
    id,
    answers: z.array(z.strictObject({ questionId: z.uuid(), value })).max(FORM_QUESTION_LIMIT),
  }),
};
