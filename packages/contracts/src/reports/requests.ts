/* What staff send about activity reports. */
import { z } from "zod";
import { optionalText } from "../shared/contact-fields";
import { idempotencyKeySchema, isoDateSchema } from "../projects/requests";
import {
  REPORT_ACTIVITY_LIMIT,
  REPORT_ANSWER_MAX_LENGTH,
  REPORT_CHALLENGE_PRIORITIES,
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_FEEDBACK_MAX_LENGTH,
  REPORT_PEOPLE_LIMIT,
  REPORT_REVIEWER_LIMIT,
  REPORT_STATUS_FILTERS,
  REPORT_TITLE_MAX_LENGTH,
  REPORT_WORK_STATUSES,
} from "./limits";

const titleSchema = z.string().trim().min(1).max(REPORT_TITLE_MAX_LENGTH);
const versionSchema = z.number().int().positive();
const distinctIds = (limit: number) =>
  z
    .array(z.uuid())
    .max(limit)
    .transform((ids) => [...new Set(ids)]);

/** What to do: the part of an activity a plan or a template holds. */
export const plannedActivitySchema = z.object({
  title: titleSchema,
  details: optionalText(REPORT_DETAILS_MAX_LENGTH),
});
export type PlannedActivity = z.infer<typeof plannedActivitySchema>;

/** How far an activity is and what came of it. */
export const activityWorkSchema = z.object({
  status: z.enum(REPORT_WORK_STATUSES),
  outcome: optionalText(REPORT_ANSWER_MAX_LENGTH),
});
export type ActivityWork = z.infer<typeof activityWorkSchema>;

/** A priority goes with a challenge; it may follow later, and sending checks that it did. */
export const endOfDaySchema = z
  .object({
    outstanding: optionalText(REPORT_ANSWER_MAX_LENGTH),
    priorities: optionalText(REPORT_ANSWER_MAX_LENGTH),
    challenges: optionalText(REPORT_ANSWER_MAX_LENGTH),
    challengePriority: z.enum(REPORT_CHALLENGE_PRIORITIES).nullable(),
  })
  .transform((day) => ({
    ...day,
    challengePriority: day.challenges ? day.challengePriority : null,
  }));
export type EndOfDay = z.infer<typeof endOfDaySchema>;

/** An activity already on the report comes with its id; without one it is new. */
const existingId = { id: z.uuid().optional() };

/** Someone's own report. A draft may still miss reviewers and activities; sending checks them. */
const ownReportFields = z.object({
  title: titleSchema,
  reviewerIds: distinctIds(REPORT_REVIEWER_LIMIT),
  activities: z
    .array(plannedActivitySchema.extend({ ...existingId, ...activityWorkSchema.shape }))
    .max(REPORT_ACTIVITY_LIMIT),
  endOfDay: endOfDaySchema,
});

export const createOwnReportSchema = ownReportFields.extend({
  idempotencyKey: idempotencyKeySchema,
});
export type CreateOwnReport = z.infer<typeof createOwnReportSchema>;
export type CreateOwnReportInput = z.input<typeof createOwnReportSchema>;

export const updateOwnReportSchema = ownReportFields.extend({ version: versionSchema });
export type UpdateOwnReport = z.infer<typeof updateOwnReportSchema>;
export type UpdateOwnReportInput = z.input<typeof updateOwnReportSchema>;

/** The plan of a report asked of someone else. */
const planFields = z.object({
  title: titleSchema,
  dueDate: isoDateSchema,
  activities: z.array(plannedActivitySchema.extend(existingId)).min(1).max(REPORT_ACTIVITY_LIMIT),
});

export const requestReportsSchema = planFields.extend({
  personIds: distinctIds(REPORT_PEOPLE_LIMIT).refine((ids) => ids.length > 0, "Choose a person"),
  idempotencyKey: idempotencyKeySchema,
});
export type RequestReports = z.infer<typeof requestReportsSchema>;
export type RequestReportsInput = z.input<typeof requestReportsSchema>;

export const updatePlanSchema = planFields.extend({ version: versionSchema });
export type UpdatePlan = z.infer<typeof updatePlanSchema>;
export type UpdatePlanInput = z.input<typeof updatePlanSchema>;

export const changeReviewersSchema = z.object({
  reviewerIds: distinctIds(REPORT_REVIEWER_LIMIT).refine(
    (ids) => ids.length > 0,
    "Choose a reviewer",
  ),
  version: versionSchema,
});
export type ChangeReviewers = z.infer<typeof changeReviewersSchema>;

/** One verdict per activity. Asking for changes needs feedback saying what to change. */
const activityVerdictSchema = z.discriminatedUnion("result", [
  z.object({ activityId: z.uuid(), result: z.literal("approved") }),
  z.object({
    activityId: z.uuid(),
    result: z.literal("changes"),
    feedback: z.string().trim().min(1).max(REPORT_FEEDBACK_MAX_LENGTH),
  }),
]);
export type ActivityVerdict = z.infer<typeof activityVerdictSchema>;

export const reviewReportSchema = z.object({
  verdicts: z.array(activityVerdictSchema).min(1).max(REPORT_ACTIVITY_LIMIT),
  note: optionalText(REPORT_FEEDBACK_MAX_LENGTH),
  version: versionSchema,
});
export type ReviewReport = z.infer<typeof reviewReportSchema>;

/** ?page=&search=&person=&status=&from=&to= on the Team list. A malformed filter is no filter. */
export const teamReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  search: z.string().trim().max(150).optional().catch(undefined),
  person: z.uuid().optional().catch(undefined),
  status: z.enum(REPORT_STATUS_FILTERS).optional().catch(undefined),
  /** Whole days, inclusive: the due day, or the day an own report was made. */
  from: isoDateSchema.optional().catch(undefined),
  to: isoDateSchema.optional().catch(undefined),
});
export type TeamReportsQuery = z.infer<typeof teamReportsQuerySchema>;

const templateFields = z.object({
  name: titleSchema,
  activities: z.array(plannedActivitySchema).min(1).max(REPORT_ACTIVITY_LIMIT),
});
export const createReportTemplateSchema = templateFields;
export type CreateReportTemplate = z.infer<typeof createReportTemplateSchema>;
export const updateReportTemplateSchema = templateFields.extend({ version: versionSchema });
export type UpdateReportTemplate = z.infer<typeof updateReportTemplateSchema>;
