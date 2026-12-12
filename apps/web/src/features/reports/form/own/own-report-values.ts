import type { ActivityReport, CreateOwnReportInput } from "@cpsdesk/contracts";
import { z } from "zod";
import { activitiesToEdit, activityForm, isBlank } from "../../activities/activity-values";
import { dayFields, dayValuesOf, lacksPriority } from "../../day/day-values";
import type { OwnStep } from "../common/report-steps";

/** Everything a report needs before it is sent. */
export const ownReportForm = z.object({
  title: z.string().trim().min(1, "reports.form.titleRequired"),
  reviewerIds: z.array(z.string()).min(1, "reports.form.reviewersRequired"),
  activities: z.array(activityForm),
  endOfDay: dayFields.refine((day) => !lacksPriority(day), {
    path: ["challengePriority"],
    message: "reports.day.priorityRequired",
  }),
});
export type OwnReportValues = z.infer<typeof ownReportForm>;

export const OWN_STEP_FIELDS: Record<OwnStep, readonly (keyof OwnReportValues)[]> = {
  details: ["title", "reviewerIds"],
  activities: ["activities"],
  endOfDay: ["endOfDay"],
};

export const ownValuesOf = (report?: ActivityReport): OwnReportValues => ({
  title: report?.title ?? "",
  reviewerIds: report?.reviewers.map(({ id }) => id) ?? [],
  activities: activitiesToEdit(report?.activities ?? []),
  endOfDay: dayValuesOf(report?.endOfDay),
});

type DraftProblem = { field: "title" | `activities.${number}.title`; message: string };

/** A draft needs only a title, and one for each activity somebody wrote in. */
export function draftProblems({ title, activities }: OwnReportValues): DraftProblem[] {
  const untitled = activities.flatMap((activity, index): DraftProblem[] =>
    activity.title.trim() || isBlank(activity)
      ? []
      : [{ field: `activities.${index}.title`, message: "reports.activity.titleRequired" }],
  );
  return title.trim()
    ? untitled
    : [{ field: "title", message: "reports.form.titleRequired" }, ...untitled];
}

/** What the API is sent. Lines nobody wrote in are left out. */
export const ownInputOf = (
  values: OwnReportValues,
): Omit<CreateOwnReportInput, "idempotencyKey"> => ({
  ...values,
  activities: values.activities.filter((activity) => !isBlank(activity)),
});
