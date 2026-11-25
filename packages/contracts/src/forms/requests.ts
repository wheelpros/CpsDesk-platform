/* What people send about forms. */
import { z } from "zod";
import {
  CLIENT_FORM_STATUSES,
  FORM_DESCRIPTION_MAX_LENGTH,
  FORM_NOTE_MAX_LENGTH,
  FORM_OPTION_LIMIT,
  FORM_OPTION_MAX_LENGTH,
  FORM_PARAGRAPH_MAX_LENGTH,
  FORM_PROMPT_MAX_LENGTH,
  FORM_QUESTION_LIMIT,
  FORM_QUESTION_TYPES,
  FORM_SECTION_LIMIT,
  FORM_SECTION_TITLE_MAX_LENGTH,
  FORM_STATUSES,
  FORM_TITLE_MAX_LENGTH,
} from "./limits";
import { optionalText } from "../shared/contact-fields";

const listFields = {
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  q: z.string().trim().max(150).optional(),
};

/** The staff list. A malformed filter is no filter. */
export const formsQuerySchema = z.object({
  ...listFields,
  status: z.enum(FORM_STATUSES).optional().catch(undefined),
  client: z.uuid().optional().catch(undefined),
});
export type FormsQuery = z.infer<typeof formsQuerySchema>;

/** The client's own list. */
export const myFormsQuerySchema = z.object({
  ...listFields,
  status: z.enum(CLIENT_FORM_STATUSES).optional().catch(undefined),
});
export type MyFormsQuery = z.infer<typeof myFormsQuerySchema>;

/** A client profile's sections: every form made for the client, or only the answered ones. */
export const clientFormsQuerySchema = z.object({
  page: listFields.page,
  status: z.enum(["answered"]).optional().catch(undefined),
});
export type ClientFormsQuery = z.infer<typeof clientFormsQuerySchema>;

const version = z.number().int().positive();

const isUnique = (values: readonly string[]) => new Set(values).size === values.length;

/** A question as the builder sends it. `id` is null until it has been saved once. */
export const formQuestionInputSchema = z
  .object({
    id: z.uuid().nullable(),
    type: z.enum(FORM_QUESTION_TYPES),
    prompt: z.string().trim().min(1).max(FORM_PROMPT_MAX_LENGTH),
    required: z.boolean(),
    options: z
      .array(z.string().trim().min(1).max(FORM_OPTION_MAX_LENGTH))
      .max(FORM_OPTION_LIMIT)
      .refine(isUnique, "The same option is there twice"),
    single: z.boolean(),
  })
  // Only a checklist has options, so another type's leftovers are dropped.
  .transform((question) =>
    question.type === "checklist" ? question : { ...question, options: [], single: false },
  )
  .refine((question) => question.type !== "checklist" || question.options.length > 0, {
    message: "A checklist needs an option",
    path: ["options"],
  });
export type FormQuestionInput = z.infer<typeof formQuestionInputSchema>;

/** One section, or the whole of a simple form when it is the only one and has no title. */
const sectionSchema = z.object({
  title: z.string().trim().min(1).max(FORM_SECTION_TITLE_MAX_LENGTH).nullable(),
  questions: z.array(formQuestionInputSchema).min(1).max(FORM_QUESTION_LIMIT),
});

const formFields = z.object({
  clientId: z.uuid(),
  title: z.string().trim().min(1).max(FORM_TITLE_MAX_LENGTH),
  description: optionalText(FORM_DESCRIPTION_MAX_LENGTH),
  sections: z
    .array(sectionSchema)
    .min(1)
    .max(FORM_SECTION_LIMIT)
    .refine((all) => all.length === 1 || all.every((section) => section.title !== null), {
      message: "Every section needs a title",
    })
    .refine(
      (all) => all.reduce((n, section) => n + section.questions.length, 0) <= FORM_QUESTION_LIMIT,
      { message: `A form holds up to ${FORM_QUESTION_LIMIT} questions` },
    )
    .refine(
      (all) =>
        isUnique(
          all.flatMap((section) => section.questions.flatMap((question) => question.id ?? [])),
        ),
      { message: "The same question is there twice" },
    ),
});

export const createFormSchema = formFields;
export type CreateForm = z.infer<typeof createFormSchema>;

/** Names the version it was edited from, so nobody's change is overwritten unseen. */
export const updateFormSchema = formFields.extend({ version });
export type UpdateForm = z.infer<typeof updateFormSchema>;

/** Approving or withdrawing the version the person saw. */
export const formVersionSchema = z.object({ version });
export type FormVersion = z.infer<typeof formVersionSchema>;

export const returnFormSchema = z.object({
  version,
  note: z.string().trim().min(1).max(FORM_NOTE_MAX_LENGTH),
});
export type ReturnForm = z.infer<typeof returnFormSchema>;

const answerText = z.string().max(FORM_PARAGRAPH_MAX_LENGTH);
const answerChoices = z.array(z.string().max(FORM_OPTION_MAX_LENGTH)).max(FORM_OPTION_LIMIT);

/** Unfinished answers by question id. Files are not kept in a draft. */
export const saveDraftSchema = z.object({
  answers: z
    .record(z.uuid(), z.union([answerText, answerChoices]))
    .refine((answers) => Object.keys(answers).length <= FORM_QUESTION_LIMIT, "Too many answers"),
});
export type SaveDraft = z.infer<typeof saveDraftSchema>;

/** What the client sends. A skipped question is left out; a file is uploaded first and named here. */
export const submitFormSchema = z.object({
  version,
  answers: z
    .array(
      z.object({
        questionId: z.uuid(),
        value: z.union([
          z.object({ text: answerText }),
          z.object({ choices: answerChoices }),
          z.object({ fileId: z.uuid() }),
        ]),
      }),
    )
    .max(FORM_QUESTION_LIMIT),
});
export type SubmitForm = z.infer<typeof submitFormSchema>;
export type SubmittedAnswer = SubmitForm["answers"][number];
