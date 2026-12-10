import type { ReportRow, ReportStage, TeamReportsQuery } from "@cpsdesk/contracts";
import { activityReports, eq, sql, type SQL, type TenantTx } from "@cpsdesk/db";
import { containsPattern } from "../../../core/http/paging";
import type { PersonLookup } from "../people/report-people";
import { canEdit, canWithdraw, isOwnReport } from "../access/report-rules";
import { isOverdue, isReviewer, reportStage } from "../access/report-scope";
import type { ReportViewer } from "../access/report-viewer";

export interface ListedReport {
  report: typeof activityReports.$inferSelect;
  stage: ReportStage;
  overdue: boolean;
  isReviewer: boolean;
  done: number;
  total: number;
}

const activityCount = sql<number>`(select count(*)::int from report_activities ra
  where ra.report_id = "activity_reports"."id")`;
const doneCount = sql<number>`(select count(*)::int from report_activities ra
  where ra.report_id = "activity_reports"."id" and ra.status = 'done')`;

export function reportsWhere(tx: TenantTx, viewerId: string, where: SQL | undefined) {
  return tx
    .select({
      report: activityReports,
      stage: reportStage,
      overdue: isOverdue,
      isReviewer: isReviewer(viewerId),
      done: doneCount,
      total: activityCount,
    })
    .from(activityReports)
    .where(where)
    .$dynamic();
}

/** The day a report belongs to: when it is due, or for an own one the day it was made. */
const reportDay = sql`coalesce("activity_reports"."due_date", ("activity_reports"."created_at"
  at time zone (select a.time_zone from agencies a where a.id = "activity_reports"."agency_id"))::date)`;

const matches = (search: string) => {
  const pattern = containsPattern(search);
  return sql`("activity_reports"."title" ilike ${pattern} or exists (select 1 from users u
    where u.id = "activity_reports"."author_user_id" and u.name ilike ${pattern}))`;
};

export function hasStatus(status: NonNullable<TeamReportsQuery["status"]>): SQL<boolean> {
  if (status === "overdue") return isOverdue;
  if (status === "unsent") return sql<boolean>`"activity_reports"."status" = 'open'`;
  return sql<boolean>`${reportStage} = ${status}`;
}

/** The Team list's search and filters as conditions; what isn't set adds none. */
export const filtersOf = (query: TeamReportsQuery): (SQL | undefined)[] => [
  query.search ? matches(query.search) : undefined,
  query.person ? eq(activityReports.authorUserId, query.person) : undefined,
  query.status ? hasStatus(query.status) : undefined,
  query.from ? sql`${reportDay} >= ${query.from}::date` : undefined,
  query.to ? sql`${reportDay} <= ${query.to}::date` : undefined,
];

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

export function presentRow(
  viewer: ReportViewer,
  row: ListedReport,
  person: PersonLookup,
): ReportRow {
  const facts = { ...row.report, isReviewer: row.isReviewer };
  return {
    ...presentSummary(row, person),
    can: { edit: canEdit(viewer, facts), withdraw: canWithdraw(viewer, facts) },
  };
}
