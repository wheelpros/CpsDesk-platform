import { z } from "zod";
import { readPageOf, recordInput } from "../mcp/paging";
import { pageInput, searchInput } from "../mcp/staff";
import {
  inquirySummarySchema,
  inquiryDetailSchema,
  inquiryQuestionSchema,
  leadSummarySchema,
  leadAnswerSchema,
  leadStatusValueSchema,
} from "./replies";
export const inquiryListInput = searchInput.extend({
  status: inquirySummarySchema.shape.status.optional(),
});
const summary = inquirySummarySchema.pick({
  id: true,
  title: true,
  status: true,
  owner: true,
  closesOn: true,
  takingAnswers: true,
  leadCount: true,
});
export const inquiryListOutput = readPageOf(summary);
export const inquiryOutput = summary.extend({
  intro: inquiryDetailSchema.shape.intro,
  questions: readPageOf(inquiryQuestionSchema),
});
export const leadListInput = pageInput
  .extend({
    inquiryId: recordInput.shape.id.optional(),
    status: leadStatusValueSchema.optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to);
const lead = leadSummarySchema.pick({
  id: true,
  name: true,
  status: true,
  source: true,
  submittedAt: true,
  inquiry: true,
});
export const leadListOutput = readPageOf(lead);
export const leadOutput = lead.extend({ answers: readPageOf(leadAnswerSchema) });
