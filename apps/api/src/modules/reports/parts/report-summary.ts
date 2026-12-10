import { isOwnReport } from "../access/report-rules";
import type { PersonLookup } from "../people/report-people.repository";
import { ListedReport } from "./listed-reports.repository";

/** What lists and the report page both say about a report. */
export const presentSummary = (row: ListedReport, person: PersonLookup) => ({
  id: row.report.id,
  title: row.report.title,
  author: person(row.report.authorUserId),
  requestedBy: isOwnReport(row.report) ? null : person(row.report.createdBy),
  dueDate: row.report.dueDate,
  stage: row.stage,
  overdue: row.overdue,
  needsHelp: row.report.challengePriority === "high" && row.stage !== "reviewed",
  progress: { done: row.done, total: row.total },
});
