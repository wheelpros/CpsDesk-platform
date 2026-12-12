import type { CreateReportTemplate, ReportTemplate } from "@cpsdesk/contracts";
import { z } from "zod";
import { activitiesToEdit, activityForm, plannedOf } from "../../activities/activity-values";

export const templateForm = z.object({
  name: z.string().trim().min(1, "reports.templates.nameRequired"),
  activities: z.array(activityForm),
});
export type TemplateValues = z.infer<typeof templateForm>;

export const templateValuesOf = (template?: ReportTemplate): TemplateValues => ({
  name: template?.name ?? "",
  activities: activitiesToEdit(template?.activities ?? []),
});

export const templateInputOf = ({ name, activities }: TemplateValues): CreateReportTemplate => ({
  name,
  activities: activities.map(plannedOf).map(({ title, details }) => ({ title, details })),
});
