import type { ReportStage } from "@cpsdesk/contracts";
import { activityReports, sql, type SQL, type TenantTx } from "@cpsdesk/db";
import { isOverdue, isReviewer, reportStage } from "../access/report-scope";

export interface ListedReport {
  report: typeof activityReports.$inferSelect;
  stage: ReportStage;
  overdue: boolean;
  isReviewer: boolean;
  done: number;
  total: number;
}

export const activityCount = sql<number>`(select count(*)::int from report_activities ra
  where ra.report_id = "activity_reports"."id")`;

export const doneCount = sql<number>`(select count(*)::int from report_activities ra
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
