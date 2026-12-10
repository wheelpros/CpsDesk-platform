import { BadRequestException } from "@nestjs/common";
import type { ReviewReport } from "@cpsdesk/contracts";
import {
  activityReports,
  and,
  desc,
  eq,
  isNull,
  recordAudit,
  reportActivityReviews,
  reportReviews,
  type Actor,
  type TenantTx,
} from "@cpsdesk/db";
import { isOwnReport } from "../access/report-rules";
import type { LockedReport } from "../access/report-writes.repository";
import { activitiesOf } from "../plan/report-activities";
import { setReviewers } from "../plan/report-reviewers";

/* Reviewing and what surrounds it, inside the transaction that locked the report. */

type ReportStatus = LockedReport["status"];

async function moveTo(tx: TenantTx, report: LockedReport, status: ReportStatus) {
  await tx
    .update(activityReports)
    .set({ status, version: report.version + 1, updatedAt: new Date() })
    .where(eq(activityReports.id, report.id));
}

/** One verdict for each activity, no more and no fewer. */
async function checkVerdicts(tx: TenantTx, report: LockedReport, input: ReviewReport) {
  const activities = await activitiesOf(tx, report.id);
  const judged = new Set(input.verdicts.map((verdict) => verdict.activityId));
  const complete =
    judged.size === input.verdicts.length &&
    judged.size === activities.length &&
    activities.every((activity) => judged.has(activity.id));
  if (!complete) throw new BadRequestException("Review every activity once");
}

/** Finishes the report, or sends it back when any activity needs changes; answers which. */
export async function saveReview(
  tx: TenantTx,
  report: LockedReport,
  reviewerId: string,
  input: ReviewReport,
  actor: Actor,
): Promise<"reviewed" | "returned"> {
  await checkVerdicts(tx, report, input);
  const needsChanges = input.verdicts.some((verdict) => verdict.result === "changes");
  const status = needsChanges ? "returned" : "reviewed";
  const [review] = await tx
    .insert(reportReviews)
    .values({
      agencyId: report.agencyId,
      reportId: report.id,
      reviewerUserId: reviewerId,
      result: needsChanges ? "changes" : "approved",
      note: input.note,
      sentAt: report.sentAt!,
    })
    .returning({ id: reportReviews.id });
  await tx.insert(reportActivityReviews).values(
    input.verdicts.map((verdict) => ({
      agencyId: report.agencyId,
      reviewId: review!.id,
      activityId: verdict.activityId,
      result: verdict.result,
      feedback: verdict.result === "changes" ? verdict.feedback : null,
    })),
  );
  await moveTo(tx, report, status);
  await recordAudit(tx, report.agencyId, actor, {
    action: `report.${status}`,
    targetType: "activity_report",
    targetId: report.id,
  });
  return status;
}

/** Back to its reviewers: the review that finished it no longer stands, and stays in its history. */
export async function reopenReport(
  tx: TenantTx,
  report: LockedReport,
  directorId: string,
  actor: Actor,
) {
  const [latest] = await tx
    .select({ id: reportReviews.id })
    .from(reportReviews)
    .where(and(eq(reportReviews.reportId, report.id), isNull(reportReviews.reopenedAt)))
    .orderBy(desc(reportReviews.createdAt), desc(reportReviews.id))
    .limit(1);
  await tx
    .update(reportReviews)
    .set({ reopenedBy: directorId, reopenedAt: new Date() })
    .where(eq(reportReviews.id, latest!.id));
  await moveTo(tx, report, "sent");
  await recordAudit(tx, report.agencyId, actor, {
    action: "report.reopened",
    targetType: "activity_report",
    targetId: report.id,
  });
}

/** Answers who joined, so they can be told about a report that already waits. */
export async function changeReviewers(
  tx: TenantTx,
  report: LockedReport,
  reviewerIds: readonly string[],
  actor: Actor,
): Promise<string[]> {
  const { added, removed } = await setReviewers(tx, report.agencyId, report.id, reviewerIds);
  if (!added.length && !removed.length) return [];
  await moveTo(tx, report, report.status);
  const isPrivateDraft = isOwnReport(report) && report.status === "open";
  if (!isPrivateDraft) {
    await recordAudit(tx, report.agencyId, actor, {
      action: "report.reviewers_changed",
      targetType: "activity_report",
      targetId: report.id,
      after: { added, removed },
    });
  }
  return added;
}
