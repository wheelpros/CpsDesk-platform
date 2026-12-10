import { BadRequestException } from "@nestjs/common";
import {
  REPORT_ACTIVITY_LIMIT,
  type ActivityWork,
  type EndOfDay,
  type PlannedActivity,
} from "@cpsdesk/contracts";
import {
  activityReports,
  and,
  eq,
  recordAudit,
  reportActivities,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import { notFound } from "../../../core/http/not-found";
import { canRemoveActivity, canWorkOn, isOwnReport } from "../access/report-rules";
import type { ReportViewer } from "../access/report-viewer";
import { reportChanged, type LockedReport } from "../access/report-writes.repository";
import { standingVerdicts } from "../open/report-reviews";
import { activitiesOf, tooManyActivities } from "../plan/report-activities";
import { reviewerIdsOf } from "../plan/report-reviewers";

/*
 * The author's work on a report, inside the transaction that locked it. Saves
 * leave the version alone: it guards the plan and the review, and an author
 * typing must not make the requester's open form stale.
 */

/** Marks work on the report: it has started, and just changed. */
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

async function activityOn(tx: TenantTx, report: LockedReport, activityId: string) {
  const [activity] = await tx
    .select()
    .from(reportActivities)
    .where(and(eq(reportActivities.id, activityId), eq(reportActivities.reportId, report.id)));
  if (!activity) throw notFound();
  return activity;
}

export async function saveWork(
  tx: TenantTx,
  viewer: ReportViewer,
  report: LockedReport,
  activityId: string,
  work: ActivityWork,
) {
  const activity = await activityOn(tx, report, activityId);
  const verdict = (await standingVerdicts(tx, report.id)).get(activity.id)?.result ?? null;
  if (!canWorkOn(viewer, report, verdict)) throw reportChanged();
  await tx.update(reportActivities).set(work).where(eq(reportActivities.id, activity.id));
  await touch(tx, report);
}

export async function addOwnActivity(
  tx: TenantTx,
  report: LockedReport,
  { title, details }: PlannedActivity,
) {
  const current = await activitiesOf(tx, report.id);
  if (current.length >= REPORT_ACTIVITY_LIMIT) throw tooManyActivities();
  await tx.insert(reportActivities).values({
    agencyId: report.agencyId,
    reportId: report.id,
    position: (current.at(-1)?.position ?? -1) + 1,
    title,
    details,
    addedByAuthor: !isOwnReport(report),
  });
  await touch(tx, report);
}

export async function removeActivity(
  tx: TenantTx,
  viewer: ReportViewer,
  report: LockedReport,
  activityId: string,
) {
  const activity = await activityOn(tx, report, activityId);
  if (!canRemoveActivity(viewer, report, activity)) {
    throw new BadRequestException("This activity is part of the request");
  }
  await tx.delete(reportActivities).where(eq(reportActivities.id, activity.id));
}

export const saveEndOfDay = (tx: TenantTx, report: LockedReport, endOfDay: EndOfDay) =>
  touch(tx, report, endOfDay);

export async function sendReport(tx: TenantTx, report: LockedReport, actor: Actor) {
  if (report.challenges && !report.challengePriority) {
    throw new BadRequestException("Choose how urgent the challenge is");
  }
  if (!(await activitiesOf(tx, report.id)).length) {
    throw new BadRequestException("Add at least one activity");
  }
  // A requested report whose reviewers have left still goes to the Director.
  if (isOwnReport(report) && !(await reviewerIdsOf(tx, report.id)).length) {
    throw new BadRequestException("Choose at least one reviewer");
  }
  await touch(tx, report, { status: "sent", sentAt: new Date(), version: report.version + 1 });
  await recordAudit(tx, report.agencyId, actor, {
    action: "report.sent",
    targetType: "activity_report",
    targetId: report.id,
  });
}
