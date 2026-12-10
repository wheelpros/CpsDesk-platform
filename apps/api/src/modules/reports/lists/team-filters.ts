import type { TeamReportsQuery } from "@cpsdesk/contracts";
import { activityReports, eq, sql, type SQL } from "@cpsdesk/db";
import { containsPattern } from "../../../core/http/paging";
import { isOverdue, reportStage } from "../access/report-scope";

/** The day a report belongs to: when it is due, or for an own one the day it was made. */
export const reportDay = sql`coalesce("activity_reports"."due_date", ("activity_reports"."created_at"
  at time zone (select a.time_zone from agencies a where a.id = "activity_reports"."agency_id"))::date)`;

export const matches = (search: string) => {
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
