/* What staff and visitors send about inquiries. */
import { z } from "zod";
import { optionalText } from "../shared/contact-fields";
import { isUnique, QUESTION_OPTION_MAX_LENGTH, questionInputSchema } from "../shared/questions";
import {
  CONTACT_RULES,
  INQUIRY_INTRO_MAX_LENGTH,
  INQUIRY_OPTION_LIMIT,
  INQUIRY_PARAGRAPH_MAX_LENGTH,
  INQUIRY_QUESTION_LIMIT,
  INQUIRY_QUESTION_TYPES,
  INQUIRY_REFERENCE_MAX_LENGTH,
  INQUIRY_SLUG_MAX_LENGTH,
  INQUIRY_SLUG_PATTERN,
  INQUIRY_STATUSES,
  INQUIRY_THANK_YOU_MAX_LENGTH,
  INQUIRY_TITLE_MAX_LENGTH,
  LEAD_NAME_MAX_LENGTH,
  LEAD_NOTE_MAX_LENGTH,
  LEAD_STATUSES,
  SETTABLE_LEAD_STATUSES,
} from "./limits";

const listFields = {
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  q: z.string().trim().max(150).optional(),
};

/** The inquiries list. "open" means taking answers today. A malformed filter is no filter. */
export const inquiriesQuerySchema = z.object({
  ...listFields,
  status: z.enum(INQUIRY_STATUSES).optional().catch(undefined),
  owner: z.uuid().optional().catch(undefined),
});
export type InquiriesQuery = z.infer<typeof inquiriesQuerySchema>;

/**
 * Leads across inquiries, or one inquiry's, or the one a client came from.
 * `workable` keeps only the leads the viewer can follow up.
 */
export const leadsQuerySchema = z.object({
  ...listFields,
  status: z.enum(LEAD_STATUSES).optional().catch(undefined),
  inquiry: z.uuid().optional().catch(undefined),
  client: z.uuid().optional().catch(undefined),
  /** Leads of the inquiries this person owns. */
  owner: z.uuid().optional().catch(undefined),
  workable: z
    .enum(["true", "false"])
    .optional()
    .catch(undefined)
    .transform((value) => value === "true"),
});
export type LeadsQuery = z.infer<typeof leadsQuerySchema>;

export const inquiryQuestionInputSchema = questionInputSchema({
  types: INQUIRY_QUESTION_TYPES,
  optionLimit: INQUIRY_OPTION_LIMIT,
});
export type InquiryQuestionInput = z.infer<typeof inquiryQuestionInputSchema>;

export const inquirySlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(INQUIRY_SLUG_MAX_LENGTH)
  .regex(INQUIRY_SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens");

const contactRule = z.enum(CONTACT_RULES);

const inquiryFields = z.object({
  title: z.string().trim().min(1).max(INQUIRY_TITLE_MAX_LENGTH),
  intro: optionalText(INQUIRY_INTRO_MAX_LENGTH),
  thankYou: optionalText(INQUIRY_THANK_YOU_MAX_LENGTH),
  reference: optionalText(INQUIRY_REFERENCE_MAX_LENGTH),
  slug: inquirySlugSchema,
  ownerUserId: z.uuid(),
  emailRule: contactRule,
  phoneRule: contactRule,
  /** The last day it takes answers, in the agency's time zone. */
  closesOn: z.iso.date().nullable(),
  takingAnswers: z.boolean(),
  questions: z
    .array(inquiryQuestionInputSchema)
    .min(1)
    .max(INQUIRY_QUESTION_LIMIT)
    .refine((all) => isUnique(all.flatMap((question) => question.id ?? [])), {
      message: "The same question is there twice",
    }),
});

const asksForContact = (inquiry: { emailRule: string; phoneRule: string }) =>
  inquiry.emailRule !== "off" || inquiry.phoneRule !== "off";
const contactCheck = { message: "Ask for an email or a phone number", path: ["phoneRule"] };

export const createInquirySchema = inquiryFields.refine(asksForContact, contactCheck);
export type CreateInquiry = z.infer<typeof createInquirySchema>;

/** Names the version it was edited from, so nobody's change is overwritten unseen. */
export const updateInquirySchema = inquiryFields
  .extend({ version: z.number().int().positive() })
  .refine(asksForContact, contactCheck);
export type UpdateInquiry = z.infer<typeof updateInquirySchema>;

export const inquiryStatusSchema = z.object({ status: z.enum(INQUIRY_STATUSES) });
export type InquiryStatusChange = z.infer<typeof inquiryStatusSchema>;

export const leadStatusSchema = z.object({ status: z.enum(SETTABLE_LEAD_STATUSES) });
export type LeadStatusChange = z.infer<typeof leadStatusSchema>;

export const leadNoteSchema = z.object({
  body: z.string().trim().min(1).max(LEAD_NOTE_MAX_LENGTH),
});
export type LeadNote = z.infer<typeof leadNoteSchema>;

const answerValue = z.union([
  z.string().max(INQUIRY_PARAGRAPH_MAX_LENGTH),
  z.array(z.string().max(QUESTION_OPTION_MAX_LENGTH)).max(INQUIRY_OPTION_LIMIT),
]);

/**
 * What a visitor sends. Contact fields and answers are checked against the
 * inquiry's own rules on the server; `website` is a field people never see.
 */
export const publicLeadSchema = z.object({
  name: z.string().trim().min(1).max(LEAD_NAME_MAX_LENGTH),
  email: z.string().trim().max(254).default(""),
  phone: z.string().trim().max(40).default(""),
  answers: z
    .record(z.uuid(), answerValue)
    .refine((answers) => Object.keys(answers).length <= INQUIRY_QUESTION_LIMIT, "Too many answers"),
  website: z.string().max(200).default(""),
  /** When the page showed the form, in milliseconds since the epoch. */
  startedAt: z.number().int().nonnegative(),
});
export type PublicLead = z.input<typeof publicLeadSchema>;
