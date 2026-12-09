/* What the API answers about inquiries. Each viewer gets only what they may know. */
import { z } from "zod";
import { pageOf } from "../shared/paging";
import {
  CONTACT_RULES,
  INQUIRY_QUESTION_TYPES,
  INQUIRY_STATUSES,
  LEAD_SOURCES,
  LEAD_STATUSES,
} from "./limits";

const countSchema = z.number().int().nonnegative();
const dateTimeSchema = z.iso.datetime({ offset: true });
const namedSchema = z.object({ id: z.uuid(), name: z.string() });

export const inquiryStatusValueSchema = z.enum(INQUIRY_STATUSES);
export type InquiryStatus = z.infer<typeof inquiryStatusValueSchema>;
export const contactRuleSchema = z.enum(CONTACT_RULES);
export type ContactRule = z.infer<typeof contactRuleSchema>;
export const inquiryQuestionTypeSchema = z.enum(INQUIRY_QUESTION_TYPES);
export type InquiryQuestionType = z.infer<typeof inquiryQuestionTypeSchema>;
export const leadStatusValueSchema = z.enum(LEAD_STATUSES);
export type LeadStatus = z.infer<typeof leadStatusValueSchema>;

export const inquirySummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  slug: z.string(),
  reference: z.string().nullable(),
  status: inquiryStatusValueSchema,
  closesOn: z.iso.date().nullable(),
  /** Open, and its closing day hasn't passed. */
  takingAnswers: z.boolean(),
  owner: namedSchema,
  leadCount: countSchema,
  newCount: countSchema,
  createdAt: dateTimeSchema,
});
export type InquirySummary = z.infer<typeof inquirySummarySchema>;

export const inquiryStatsSchema = z.object({
  takingAnswers: countSchema,
  newLeads: countSchema,
  leadsThisMonth: countSchema,
  leadsLastMonth: countSchema,
  /** Leads made clients since the month began. */
  wonThisMonth: countSchema,
});
export type InquiryStats = z.infer<typeof inquiryStatsSchema>;

export const inquiryPageSchema = pageOf(inquirySummarySchema).extend({
  stats: inquiryStatsSchema,
  /** Account managers who own an inquiry, for the filter. */
  owners: z.array(namedSchema),
  /** The viewer may create, edit, close and delete inquiries. */
  canManage: z.boolean(),
});
export type InquiryPage = z.infer<typeof inquiryPageSchema>;

export const inquiryQuestionSchema = z.object({
  id: z.uuid(),
  type: inquiryQuestionTypeSchema,
  prompt: z.string(),
  required: z.boolean(),
  options: z.array(z.string()),
  single: z.boolean(),
});
export type InquiryQuestion = z.infer<typeof inquiryQuestionSchema>;

export const inquiryDetailSchema = inquirySummarySchema.extend({
  intro: z.string().nullable(),
  thankYou: z.string().nullable(),
  emailRule: contactRuleSchema,
  phoneRule: contactRuleSchema,
  version: z.number().int().positive(),
  questions: z.array(inquiryQuestionSchema),
  canManage: z.boolean(),
});
export type InquiryDetail = z.infer<typeof inquiryDetailSchema>;

/** Staff who can own an inquiry, for the builder. */
export const inquiryOwnersSchema = z.object({ items: z.array(namedSchema) });
export type InquiryOwners = z.infer<typeof inquiryOwnersSchema>;

export const leadSummarySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  status: leadStatusValueSchema,
  source: z.enum(LEAD_SOURCES),
  submittedAt: dateTimeSchema,
  inquiry: z.object({ id: z.uuid(), title: z.string() }),
});
export type LeadSummary = z.infer<typeof leadSummarySchema>;

export const leadPageSchema = pageOf(leadSummarySchema).extend({
  /** Leads in each status under the same search and inquiry, whatever status is filtered. */
  counts: z.record(leadStatusValueSchema, countSchema),
});
export type LeadPage = z.infer<typeof leadPageSchema>;

export const leadAnswerSchema = z.object({
  prompt: z.string(),
  text: z.string().nullable(),
  choices: z.array(z.string()).nullable(),
  /** The question has since been removed from the inquiry. */
  removed: z.boolean(),
});
export type LeadAnswer = z.infer<typeof leadAnswerSchema>;

export const leadNoteReplySchema = z.object({
  id: z.uuid(),
  authorName: z.string(),
  body: z.string(),
  createdAt: dateTimeSchema,
});
export type LeadNoteReply = z.infer<typeof leadNoteReplySchema>;

export const leadDetailSchema = leadSummarySchema.extend({
  answers: z.array(leadAnswerSchema),
  notes: z.array(leadNoteReplySchema),
  /** The client account made from this lead, while it exists. */
  client: namedSchema.nullable(),
  owner: namedSchema,
  can: z.object({ work: z.boolean(), delete: z.boolean() }),
});
export type LeadDetail = z.infer<typeof leadDetailSchema>;

/** The public form, or a short note when it isn't taking answers. */
export const publicInquirySchema = z.discriminatedUnion("state", [
  z.object({
    state: z.literal("open"),
    title: z.string(),
    intro: z.string().nullable(),
    emailRule: contactRuleSchema,
    phoneRule: contactRuleSchema,
    questions: z.array(inquiryQuestionSchema),
  }),
  z.object({ state: z.literal("closed"), title: z.string() }),
]);
export type PublicInquiry = z.infer<typeof publicInquirySchema>;

export const publicLeadReceiptSchema = z.object({ thankYou: z.string().nullable() });
export type PublicLeadReceipt = z.infer<typeof publicLeadReceiptSchema>;
