import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { reportTemplateSchema } from "../../reports/replies";
import {
  changeReviewersSchema,
  createReportTemplateSchema,
  requestReportsSchema,
  updatePlanSchema,
} from "../../reports/requests";
import { readPage, readPageOf, recordId } from "../paging";

export const reportReads = {
  // Templates only matter to someone planning reports, so they come with that area.
  list_report_templates: "report_requests:write",
} as const satisfies Record<string, AccessScope>;
export const reportChanges = {
  request_activity_report: "report_requests:write",
  update_requested_report: "report_requests:write",
  withdraw_requested_report: "report_requests:write",
  set_report_reviewers: "report_requests:write",
  reopen_activity_report: "report_requests:write",
  save_report_template: "report_requests:write",
  delete_report_template: "report_requests:write",
} as const satisfies Record<string, AccessScope>;

export const reportTemplatesInput = z.strictObject({ page: readPage });
export const reportTemplatesOutput = readPageOf(reportTemplateSchema.omit({ version: true }));

const target = z.strictObject({ id: recordId });
export const reportChangeInputs = {
  request_activity_report: requestReportsSchema.omit({ idempotencyKey: true }).strict(),
  // activities replaces the whole plan; an activity kept from it comes with its id.
  update_requested_report: updatePlanSchema
    .omit({ version: true })
    .partial()
    .extend({ id: recordId })
    .strict(),
  withdraw_requested_report: target,
  set_report_reviewers: changeReviewersSchema
    .omit({ version: true })
    .extend({ id: recordId })
    .strict(),
  reopen_activity_report: target,
  save_report_template: createReportTemplateSchema.extend({ id: recordId.optional() }).strict(),
  delete_report_template: target,
} satisfies Record<keyof typeof reportChanges, z.ZodObject>;
