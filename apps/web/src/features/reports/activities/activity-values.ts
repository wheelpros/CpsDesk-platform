import { REPORT_WORK_STATUSES, type ReportActivity } from "@cpsdesk/contracts";
import { z } from "zod";

/** An activity in a form. A plan or a template uses only its title and details. */
export const activityForm = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "reports.activity.titleRequired"),
  details: z.string(),
  status: z.enum(REPORT_WORK_STATUSES),
  outcome: z.string(),
});
export type ActivityValues = z.infer<typeof activityForm>;

/** Any report form: they all hold a list of activities, edited by the same parts. */
export interface WithActivities {
  activities: ActivityValues[];
}

/** What to do, from a saved report, a template or the last report; with the work on it, if any. */
export type Planned = Pick<ReportActivity, "title" | "details"> &
  Partial<Pick<ReportActivity, "id" | "status" | "outcome">>;

export const activityValuesOf = (activity: Planned): ActivityValues => ({
  id: activity.id,
  title: activity.title,
  details: activity.details ?? "",
  status: activity.status ?? "todo",
  outcome: activity.outcome ?? "",
});

export const blankActivity = (): ActivityValues => activityValuesOf({ title: "", details: null });

/** Saved activities, or one empty line to start from. */
export const activitiesToEdit = (activities: readonly Planned[]): ActivityValues[] =>
  activities.length ? activities.map(activityValuesOf) : [blankActivity()];

/** An added line nobody wrote in. */
export const isBlank = ({ id, title, details, outcome }: ActivityValues) =>
  !id && ![title, details, outcome].some((text) => text.trim());

/** What to do, as a plan sends it. */
export const plannedOf = ({ id, title, details }: ActivityValues) => ({ id, title, details });
