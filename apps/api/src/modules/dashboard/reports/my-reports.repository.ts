import { activityReports, and, eq, or, users, type TenantTx } from "@cpsdesk/db";
import {
  awaitsReviewBy,
  isOverdue,
  mineScope,
  needsAuthor,
  reportStage,
} from "../../reports/access/report-scope";
import type { ReportViewer } from "../../reports/access/report-viewer";
import { unsentDueDate } from "./report-progress";

export type MyReportRow = Awaited<ReturnType<typeof myReports>>[number];

/** Reports that need the person: theirs to fill in or fix, and others' waiting for their review. */
export const myReports = (tx: TenantTx, viewer: ReportViewer) =>
  tx
    .select({
      reportId: activityReports.id,
      title: activityReports.title,
      authorName: users.name,
      stage: reportStage,
      dueDate: unsentDueDate,
      overdue: isOverdue,
    })
    .from(activityReports)
    .leftJoin(users, eq(users.id, activityReports.authorUserId))
    .where(or(and(mineScope(viewer.id), needsAuthor), awaitsReviewBy(viewer)));
