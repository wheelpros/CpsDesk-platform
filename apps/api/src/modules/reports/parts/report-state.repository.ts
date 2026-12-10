import { activityReports, eq, type TenantTx } from "@cpsdesk/db";
import type { LockedReport } from "../access/report-writes.repository";

/**
 * Marks the author's work on the report: it has started, and just changed.
 * The version stays as it is: it guards the plan and the review, and an author
 * typing must not make the requester's open form stale.
 */
export async function touch(
  tx: TenantTx,
  report: LockedReport,
  changes: Partial<typeof activityReports.$inferInsert> = {},
) {
  const now = new Date();
  await tx
    .update(activityReports)
    .set({ ...changes, startedAt: report.startedAt ?? now, updatedAt: now })
    .where(eq(activityReports.id, report.id));
}

/** Moves the report on. Its new version makes forms opened before this stale. */
export async function moveTo(tx: TenantTx, report: LockedReport, status: LockedReport["status"]) {
  await tx
    .update(activityReports)
    .set({ status, version: report.version + 1, updatedAt: new Date() })
    .where(eq(activityReports.id, report.id));
}
