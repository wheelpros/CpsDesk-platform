import {
  activityReports,
  eq,
  recordAudit,
  reportFiles,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import { isOwnReport } from "../../access/report-rules";
import type { LockedReport } from "../../access/report-writes.repository";

/** Removes the report; answers the stored objects to erase after the commit. */
export async function withdrawReport(
  tx: TenantTx,
  report: LockedReport,
  actor: Actor,
): Promise<string[]> {
  const files = await tx
    .select({ key: reportFiles.storageKey })
    .from(reportFiles)
    .where(eq(reportFiles.reportId, report.id));
  await tx.delete(activityReports).where(eq(activityReports.id, report.id));
  // Nobody else ever saw an own draft, so Tracking doesn't either.
  if (!isOwnReport(report)) {
    await recordAudit(tx, report.agencyId, actor, {
      action: "report.withdrawn",
      targetType: "activity_report",
      targetId: report.id,
      label: report.title,
      clientAccountId: null,
      before: { title: report.title, userId: report.authorUserId },
    });
  }
  return files.map((file) => file.key);
}
