/* What the API answers about activity reports. */
import { z } from "zod";
import { listOf, pageOf } from "../shared/paging";
import { storedFileSchema } from "../phases/replies";
import { projectStaffMemberSchema } from "../projects/replies";
import {
  REPORT_CHALLENGE_PRIORITIES,
  REPORT_STAGES,
  REPORT_VERDICTS,
  REPORT_WORK_STATUSES,
} from "./limits";

const moment = z.iso.datetime({ offset: true });
const tally = z.number().int().nonnegative();

export const reportStageSchema = z.enum(REPORT_STAGES);
export type ReportStage = z.infer<typeof reportStageSchema>;
export const reportWorkStatusSchema = z.enum(REPORT_WORK_STATUSES);
export type ReportWorkStatus = z.infer<typeof reportWorkStatusSchema>;
export const reportVerdictSchema = z.enum(REPORT_VERDICTS);
export type ReportVerdict = z.infer<typeof reportVerdictSchema>;

/** Someone on a report. The name is null once their account is deleted. */
export const reportPersonSchema = z.object({
  id: z.uuid(),
  name: z.string().nullable(),
  role: z.string().nullable(),
  photoUrl: z.string().nullable(),
});
export type ReportPerson = z.infer<typeof reportPersonSchema>;

const reportSummary = {
  id: z.uuid(),
  title: z.string(),
  author: reportPersonSchema,
  /** Who asked for it; null for the author's own report. */
  requestedBy: reportPersonSchema.nullable(),
  dueDate: z.iso.date().nullable(),
  stage: reportStageSchema,
  overdue: z.boolean(),
  /** A high-priority challenge on a report that isn't reviewed yet. */
  needsHelp: z.boolean(),
  progress: z.object({ done: tally, total: tally }),
};

export const reportRowSchema = z.object({
  ...reportSummary,
  can: z.object({ edit: z.boolean(), withdraw: z.boolean() }),
});
export type ReportRow = z.infer<typeof reportRowSchema>;

/** My reports: what needs the viewer first, then what they sent. */
export const myReportsPageSchema = pageOf(reportRowSchema).extend({ needsYou: tally });
export type MyReportsPage = z.infer<typeof myReportsPageSchema>;

/** The Team list, with its tiles counted before any filter. */
export const teamReportsPageSchema = pageOf(reportRowSchema).extend({
  counts: z.object({ review: tally, changes: tally, unsent: tally, overdue: tally }),
});
export type TeamReportsPage = z.infer<typeof teamReportsPageSchema>;

/** What the pages and forms need up front. People are left out of lists the viewer can't use. */
export const reportOptionsSchema = z.object({
  /** The agency's day: the default due day, and the earliest one. */
  today: z.iso.date(),
  can: z.object({
    createOwn: z.boolean(),
    request: z.boolean(),
    seeTeam: z.boolean(),
    manageTemplates: z.boolean(),
  }),
  /** Reports waiting for the viewer to review them. */
  toReview: tally,
  /** Who a report can be requested from. */
  people: z.array(projectStaffMemberSchema),
  /** Who can review a report of the viewer's, or one they requested. Never the viewer themself. */
  reviewers: z.array(projectStaffMemberSchema),
});
export type ReportOptions = z.infer<typeof reportOptionsSchema>;

export const reportActivitySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  details: z.string().nullable(),
  status: reportWorkStatusSchema,
  outcome: z.string().nullable(),
  /** What the latest review said; null before one. */
  verdict: reportVerdictSchema.nullable(),
  feedback: z.string().nullable(),
  /** The viewer may change its status and outcome now. */
  canWork: z.boolean(),
  canRemove: z.boolean(),
});
export type ReportActivity = z.infer<typeof reportActivitySchema>;

/** The report's story. changes counts the activities a review sent back. */
export const reportEventSchema = z.object({
  kind: z.enum(["created", "requested", "started", "sent", "returned", "reviewed", "reopened"]),
  at: moment,
  by: z.string().nullable(),
  note: z.string().nullable(),
  changes: tally,
});
export type ReportEvent = z.infer<typeof reportEventSchema>;

export const activityReportSchema = z.object({
  ...reportSummary,
  activities: z.array(reportActivitySchema),
  endOfDay: z.object({
    outstanding: z.string().nullable(),
    priorities: z.string().nullable(),
    challenges: z.string().nullable(),
    challengePriority: z.enum(REPORT_CHALLENGE_PRIORITIES).nullable(),
  }),
  files: z.array(storedFileSchema),
  reviewers: z.array(reportPersonSchema),
  /** Newest first. */
  history: z.array(reportEventSchema),
  can: z.object({
    /** Change the plan, or the whole of an own draft. */
    edit: z.boolean(),
    withdraw: z.boolean(),
    addActivity: z.boolean(),
    writeEndOfDay: z.boolean(),
    addFiles: z.boolean(),
    /** Files stay once the report has been sent. */
    removeFiles: z.boolean(),
    send: z.boolean(),
    review: z.boolean(),
    changeReviewers: z.boolean(),
    reopen: z.boolean(),
  }),
  version: z.number().int().positive(),
});
export type ActivityReport = z.infer<typeof activityReportSchema>;

export const createdReportSchema = z.object({ id: z.uuid() });
export type CreatedReport = z.infer<typeof createdReportSchema>;

export const requestedReportsSchema = z.object({ ids: z.array(z.uuid()) });
export type RequestedReports = z.infer<typeof requestedReportsSchema>;

/** Activities not done on the last report the viewer sent. */
export const unfinishedActivitiesSchema = listOf(
  z.object({ title: z.string(), details: z.string().nullable() }),
);
export type UnfinishedActivities = z.infer<typeof unfinishedActivitiesSchema>;

export const reportTemplateSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  activities: z.array(z.object({ title: z.string(), details: z.string().nullable() })),
  createdBy: z.string().nullable(),
  version: z.number().int().positive(),
});
export type ReportTemplate = z.infer<typeof reportTemplateSchema>;

export const reportTemplatesSchema = listOf(reportTemplateSchema);
export type ReportTemplates = z.infer<typeof reportTemplatesSchema>;
