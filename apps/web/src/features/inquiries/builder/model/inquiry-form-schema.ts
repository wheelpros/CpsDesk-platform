import {
  CONTACT_RULES,
  INQUIRY_INTRO_MAX_LENGTH,
  INQUIRY_OPTION_LIMIT,
  INQUIRY_QUESTION_LIMIT,
  INQUIRY_QUESTION_TYPES,
  INQUIRY_REFERENCE_MAX_LENGTH,
  INQUIRY_THANK_YOU_MAX_LENGTH,
  INQUIRY_TITLE_MAX_LENGTH,
  QUESTION_OPTION_MAX_LENGTH,
  QUESTION_PROMPT_MAX_LENGTH,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { isSlug } from "./slug";

const E = "inquiries.builder.errors";

const question = z
  .object({
    /** The saved question's id; null until it has been saved once. */
    questionId: z.string().nullable(),
    type: z.enum(INQUIRY_QUESTION_TYPES),
    prompt: z.string().trim().min(1, `${E}.prompt`).max(QUESTION_PROMPT_MAX_LENGTH, `${E}.tooLong`),
    required: z.boolean(),
    options: z.array(z.string().max(QUESTION_OPTION_MAX_LENGTH, `${E}.tooLong`)),
    single: z.boolean(),
  })
  .superRefine((value, context) => {
    if (value.type !== "checklist") return;
    const options = value.options.map((option) => option.trim());
    const problem = options.some((option) => !option)
      ? "optionEmpty"
      : options.length === 0
        ? "optionNeeded"
        : new Set(options).size !== options.length
          ? "optionTwice"
          : options.length > INQUIRY_OPTION_LIMIT
            ? "optionLimit"
            : null;
    if (problem)
      context.addIssue({ code: "custom", path: ["options"], message: `${E}.${problem}` });
  });

interface FormRules {
  /** The agency's today, YYYY-MM-DD: a new closing day can't be earlier. */
  today: string;
  /** The saved closing day, which may stay even once past: the inquiry has simply ended. */
  savedClosesOn: string | null;
}

/** The rules the API checks, with the reader's own messages. */
export const inquiryForm = ({ today, savedClosesOn }: FormRules) =>
  z
    .object({
      title: z.string().trim().min(1, `${E}.title`).max(INQUIRY_TITLE_MAX_LENGTH, `${E}.tooLong`),
      intro: z.string().max(INQUIRY_INTRO_MAX_LENGTH, `${E}.tooLong`),
      slug: z.string().trim().refine(isSlug, `${E}.slug`),
      emailRule: z.enum(CONTACT_RULES),
      phoneRule: z.enum(CONTACT_RULES),
      questions: z
        .array(question)
        .min(1, `${E}.questionNeeded`)
        .max(INQUIRY_QUESTION_LIMIT, `${E}.questionLimit`),
      thankYou: z.string().max(INQUIRY_THANK_YOU_MAX_LENGTH, `${E}.tooLong`),
      ownerUserId: z.string().min(1, `${E}.owner`),
      reference: z.string().max(INQUIRY_REFERENCE_MAX_LENGTH, `${E}.tooLong`),
      closesOn: z
        .string()
        .refine((day) => !day || day === savedClosesOn || day >= today, `${E}.closesInThePast`),
      takingAnswers: z.boolean(),
    })
    .refine((values) => values.emailRule !== "off" || values.phoneRule !== "off", {
      message: `${E}.contact`,
      path: ["phoneRule"],
      // Checked even while other fields still need fixing, so the step shows it at once.
      when: ({ value }) => isContactPair(value),
    });

const isContactPair = (value: unknown): value is { emailRule: string; phoneRule: string } =>
  typeof value === "object" && value !== null && "emailRule" in value && "phoneRule" in value;

export type InquiryFormValues = z.infer<ReturnType<typeof inquiryForm>>;
export type QuestionValues = InquiryFormValues["questions"][number];
