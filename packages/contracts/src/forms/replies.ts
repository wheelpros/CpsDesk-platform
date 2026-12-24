/* What the API answers about forms. Each viewer gets only what they may know. */
import { z } from "zod";
import { pageOf } from "../shared/paging";
import { CLIENT_FORM_STATUSES, FORM_QUESTION_TYPES, FORM_STATUSES } from "./limits";

const countSchema = z.number().int().nonnegative();
const dateSchema = z.iso.datetime({ offset: true });
const namedSchema = z.object({ id: z.uuid(), name: z.string() });

export const formStatusSchema = z.enum(FORM_STATUSES);
export type FormStatus = z.infer<typeof formStatusSchema>;
export const formQuestionTypeSchema = z.enum(FORM_QUESTION_TYPES);
export type FormQuestionType = z.infer<typeof formQuestionTypeSchema>;

/** What the viewer may do with a form; the API checks it again on every request. */
const formActionsSchema = z.object({
  edit: z.boolean(),
  review: z.boolean(),
  withdraw: z.boolean(),
  delete: z.boolean(),
  sendAgain: z.boolean(),
  readResponse: z.boolean(),
});
export type FormActions = z.infer<typeof formActionsSchema>;

/** The first questions, as a card lists them. */
const cardQuestionSchema = z.object({ type: formQuestionTypeSchema, prompt: z.string() });

export const formSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  status: formStatusSchema,
  client: namedSchema,
  author: namedSchema,
  questionCount: countSchema,
  firstQuestions: z.array(cardQuestionSchema),
  /** When it entered its current status. */
  since: dateSchema,
  /** Sent back with an action, so nobody decides on a version they haven't seen. */
  version: z.number().int().positive(),
  can: formActionsSchema,
});
export type FormSummary = z.infer<typeof formSummarySchema>;

const statusCountsSchema = z.record(formStatusSchema, countSchema);
export type FormStatusCounts = z.infer<typeof statusCountsSchema>;

export const formPageSchema = pageOf(formSummarySchema).extend({
  /** Forms in each status under the same search and client, whatever status is filtered. */
  counts: statusCountsSchema,
  longestInReview: z
    .object({ id: z.uuid(), title: z.string(), clientName: z.string(), since: dateSchema })
    .nullable(),
  /** Clients that have a form in the viewer's list, for the filter. */
  clients: z.array(namedSchema),
});
export type FormPage = z.infer<typeof formPageSchema>;

export const formQuestionSchema = z.object({
  id: z.uuid(),
  type: formQuestionTypeSchema,
  prompt: z.string(),
  required: z.boolean(),
  options: z.array(z.string()),
  single: z.boolean(),
});
export type FormQuestion = z.infer<typeof formQuestionSchema>;

/** A simple form is one section without a title. */
export const formSectionSchema = z.object({
  title: z.string().nullable(),
  questions: z.array(formQuestionSchema),
});
export type FormSection = z.infer<typeof formSectionSchema>;

export const formDetailSchema = formSummarySchema.extend({
  description: z.string().nullable(),
  reviewNote: z.string().nullable(),
  /** The client has been able to see it at some point, so it can't move to another client. */
  released: z.boolean(),
  sections: z.array(formSectionSchema),
});
export type FormDetail = z.infer<typeof formDetailSchema>;

/** Clients the viewer may build a form for. */
export const formClientsSchema = z.object({ items: z.array(namedSchema) });
export type FormClients = z.infer<typeof formClientsSchema>;

export const formAnswerSchema = z.object({
  questionId: z.uuid(),
  text: z.string().nullable(),
  choices: z.array(z.string()).nullable(),
  file: z
    .object({
      id: z.uuid(),
      name: z.string(),
      sizeBytes: z.number().int().positive(),
      downloadUrl: z.string(),
    })
    .nullable(),
});
export type FormAnswer = z.infer<typeof formAnswerSchema>;

export const formResponseSchema = z.object({
  submittedBy: z.string(),
  submittedAt: dateSchema,
  answers: z.array(formAnswerSchema),
});
export type FormResponse = z.infer<typeof formResponseSchema>;

export const clientFormStatusSchema = z.enum(CLIENT_FORM_STATUSES);
export type ClientFormStatus = z.infer<typeof clientFormStatusSchema>;

/** A form as its client sees it. No author, reviewer or note. */
export const myFormSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  status: clientFormStatusSchema,
  questionCount: countSchema,
  firstQuestions: z.array(cardQuestionSchema),
  since: dateSchema,
  /** How many questions the person looking has a saved answer for. */
  started: countSchema,
});
export type MyFormSummary = z.infer<typeof myFormSummarySchema>;

export const myFormPageSchema = pageOf(myFormSummarySchema).extend({
  counts: z.record(clientFormStatusSchema, countSchema),
});
export type MyFormPage = z.infer<typeof myFormPageSchema>;

export const myFormSchema = myFormSummarySchema.extend({
  description: z.string().nullable(),
  version: z.number().int().positive(),
  sections: z.array(formSectionSchema),
  /** The viewer's own unfinished answers. */
  draft: z.record(z.uuid(), z.union([z.string(), z.array(z.string())])),
  /** Teammates who have started answering too. */
  startedBy: z.array(z.string()),
  response: formResponseSchema.nullable(),
});
export type MyForm = z.infer<typeof myFormSchema>;

/** A file waiting to be sent with the answers. */
export const uploadedAnswerFileSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  sizeBytes: z.number().int().positive(),
});
export type UploadedAnswerFile = z.infer<typeof uploadedAnswerFileSchema>;

/** A row of a client profile's Surveys assigned and Responses. */
export const clientFormSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  status: formStatusSchema,
  since: dateSchema,
  client: namedSchema,
  author: namedSchema,
  /** Null until it is answered. */
  submittedBy: z.string().nullable(),
  version: z.number().int().positive(),
  /** Null when the viewer may not open the form. */
  can: formActionsSchema.nullable(),
});
export type ClientForm = z.infer<typeof clientFormSchema>;
export const clientFormPageSchema = pageOf(clientFormSchema);
export type ClientFormPage = z.infer<typeof clientFormPageSchema>;
