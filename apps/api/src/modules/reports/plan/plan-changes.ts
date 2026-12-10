import type { UpdateOwnReport, UpdatePlan } from "@cpsdesk/contracts";
import {
  activityReports,
  eq,
  recordAudit,
  reportFiles,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import { isOwnReport } from "../access/report-rules";
import type { LockedReport } from "../access/report-writes.repository";
import { activitiesOf, replaceActivities, replacePlan } from "./report-activities";
import { setReviewers } from "./report-reviewers";
import { isStarted } from "./report-started";

/* Changes to a report before it is sent, inside the transaction that locked it. */

export async function saveOwnDraft(tx: TenantTx, report: LockedReport, input: UpdateOwnReport) {
  const { id, agencyId } = report;
  const { title, endOfDay, activities, reviewerIds } = input;
  const started = isStarted(activities, endOfDay);
  await tx
    .update(activityReports)
    .set({
      title,
      ...endOfDay,
      startedAt: report.startedAt ?? (started ? new Date() : null),
      version: report.version + 1,
      updatedAt: new Date(),
    })
    .where(eq(activityReports.id, id));
  await replaceActivities(tx, agencyId, id, await activitiesOf(tx, id), activities);
  await setReviewers(tx, agencyId, id, reviewerIds);
}

export async function savePlan(
  tx: TenantTx,
  report: LockedReport,
  input: UpdatePlan,
  actor: Actor,
) {
  const { title, dueDate, activities } = input;
  await tx
    .update(activityReports)
    .set({ title, dueDate, version: report.version + 1, updatedAt: new Date() })
    .where(eq(activityReports.id, report.id));
  await replacePlan(tx, report.agencyId, report.id, activities);
  await recordAudit(tx, report.agencyId, actor, {
    action: "report.plan_changed",
    targetType: "activity_report",
    targetId: report.id,
    before: { title: report.title, dueDate: report.dueDate },
    after: { title, dueDate },
  });
}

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
