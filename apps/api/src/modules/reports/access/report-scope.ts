import type { ReportStage } from "@cpsdesk/contracts";
import { agencyToday, sql, type SQL } from "@cpsdesk/db";
import { mayReview } from "./report-rules";
import type { ReportViewer } from "./report-viewer";

/*
 * The SQL side of who sees which report and where it stands, used by every
 * report query. Columns are named in full ("activity_reports"."id"): inside a
 * subquery an unqualified name would bind to the subquery's own table.
 */

export const reportStage = sql<ReportStage>`case "activity_reports"."status"
  when 'sent' then 'review'
  when 'returned' then 'changes'
  when 'reviewed' then 'reviewed'
  else case when "activity_reports"."started_at" is null then 'todo' else 'progress' end end`;

export const isOverdue = sql<boolean>`("activity_reports"."status" = 'open'
  and coalesce("activity_reports"."due_date" < ${agencyToday}, false))`;

export const isReviewer = (userId: string) => sql<boolean>`exists (select 1 from report_reviewers rr
  where rr.report_id = "activity_reports"."id" and rr.user_id = ${userId})`;

/** The author still has something to do on it. */
export const needsAuthor = sql<boolean>`"activity_reports"."status" in ('open', 'returned')`;

const isAuthor = (userId: string) => sql<boolean>`"activity_reports"."author_user_id" = ${userId}`;

/** Someone's own report stays with them until they send it. */
const isOwnDraft = sql`("activity_reports"."created_by" = "activity_reports"."author_user_id"
  and "activity_reports"."status" = 'open')`;

/**
 * Whose reports a viewer reaches beyond their own: everyone's with
 * reports.view_all (the Director always), otherwise the ones they requested
 * or review. Managers and departments join here once Team settings exist.
 */
function reaches(viewer: ReportViewer): SQL {
  if (viewer.holds.has("reports.view_all")) return sql`true`;
  return sql`("activity_reports"."created_by" = ${viewer.id} or ${isReviewer(viewer.id)})`;
}

export const teamScope = (viewer: ReportViewer) =>
  sql<boolean>`(not ${isAuthor(viewer.id)} and not ${isOwnDraft} and ${reaches(viewer)})`;

export const mineScope = isAuthor;

export const reportScope = (viewer: ReportViewer) =>
  sql<boolean>`(${isAuthor(viewer.id)} or ${teamScope(viewer)})`;

/** Sent and waiting for this viewer: a chosen reviewer, or the Director once no active reviewer is left. */
export function awaitsReviewBy(viewer: ReportViewer): SQL<boolean> {
  if (!mayReview(viewer)) return sql<boolean>`false`;
  const nobodyLeft = viewer.isDirector
    ? sql`not exists (select 1 from report_reviewers rr
        join users reviewer on reviewer.id = rr.user_id
        where rr.report_id = "activity_reports"."id" and reviewer.status = 'active')`
    : sql`false`;
  return sql<boolean>`("activity_reports"."status" = 'sent' and not ${isAuthor(viewer.id)}
    and (${isReviewer(viewer.id)} or ${nobodyLeft}))`;
}
