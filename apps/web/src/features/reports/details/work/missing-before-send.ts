import type { ActivityReport } from "@cpsdesk/contracts";
import { lacksPriority, type DayValues } from "../../day/day-values";

/** What the API would refuse the report for, as the sentence to show; null when it can go. */
export function missingBeforeSend(report: ActivityReport, day: DayValues): string | null {
  if (!report.activities.length) return "reports.activity.required";
  if (lacksPriority(day)) return "reports.day.priorityRequired";
  // A requested report whose reviewers have left still goes to the Director.
  if (!report.requestedBy && !report.reviewers.length) return "reports.form.reviewersRequired";
  return null;
}
