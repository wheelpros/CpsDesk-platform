import type { ActivityReport, UpdatePlanInput } from "@cpsdesk/contracts";
import { z } from "zod";
import { activitiesToEdit, activityForm, plannedOf } from "../../activities/activity-values";
import type { RequestStep } from "../common/report-steps";

interface RequestRules {
  /** The agency's day: the earliest a report can be due. */
  today: string;
  /** The plan being edited, whose due day may stay though it has passed. */
  report?: ActivityReport;
}

export const requestForm = ({ today, report }: RequestRules) =>
  z.object({
    title: z.string().trim().min(1, "reports.form.titleRequired"),
    /** A plan already has its one person, so only a new request chooses. */
    personIds: z.array(z.string()).min(report ? 0 : 1, "reports.form.peopleRequired"),
    dueDate: z.string().refine((day) => day >= today || (day !== "" && day === report?.dueDate), {
      message: "reports.form.dueRequired",
    }),
    activities: z.array(activityForm),
  });
export type RequestValues = z.infer<ReturnType<typeof requestForm>>;

export const REQUEST_STEP_FIELDS: Record<RequestStep, readonly (keyof RequestValues)[]> = {
  details: ["title", "personIds", "dueDate"],
  activities: ["activities"],
  preview: [],
};

export const requestValuesOf = ({ today, report }: RequestRules): RequestValues => ({
  title: report?.title ?? "",
  personIds: [],
  dueDate: report?.dueDate ?? today,
  activities: activitiesToEdit(report?.activities ?? []),
});

export const planOf = (values: RequestValues): Omit<UpdatePlanInput, "version"> => ({
  title: values.title,
  dueDate: values.dueDate,
  activities: values.activities.map(plannedOf),
});
