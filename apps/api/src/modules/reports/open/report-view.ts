import type { ActivityReport, ReportActivity, StoredFile } from "@cpsdesk/contracts";
import {
  canAddActivity,
  canAddFiles,
  canChangeReviewers,
  canEdit,
  canFillIn,
  canRemoveActivity,
  canRemoveFiles,
  canReopen,
  canReview,
  canSend,
  canWithdraw,
  canWorkOn,
  type ReportFacts,
} from "../access/report-rules";
import type { ReportViewer } from "../access/report-viewer";
import { presentSummary } from "../parts/report-summary";
import { historyOf } from "./report-history";
import type { ReportRecord } from "./report.repository";

const presentFile = (file: ReportRecord["files"][number]): StoredFile => ({
  id: file.id,
  name: file.name,
  contentType: file.contentType,
  sizeBytes: file.sizeBytes,
  url: `/api/activity-reports/files/${file.id}`,
});

function presentActivity(
  viewer: ReportViewer,
  facts: ReportFacts,
  activity: ReportRecord["activities"][number],
  verdicts: ReportRecord["verdicts"],
): ReportActivity {
  const verdict = verdicts.get(activity.id);
  return {
    id: activity.id,
    title: activity.title,
    details: activity.details,
    status: activity.status,
    outcome: activity.outcome,
    verdict: verdict?.result ?? null,
    feedback: verdict?.feedback ?? null,
    canWork: canWorkOn(viewer, facts, verdict?.result ?? null),
    canRemove: canRemoveActivity(viewer, facts, activity),
  };
}

export function presentReport(viewer: ReportViewer, record: ReportRecord): ActivityReport {
  const { report, person } = record;
  const facts = { ...report, isReviewer: record.isReviewer };
  return {
    ...presentSummary(record, person),
    activities: record.activities.map((activity) =>
      presentActivity(viewer, facts, activity, record.verdicts),
    ),
    endOfDay: {
      outstanding: report.outstanding,
      priorities: report.priorities,
      challenges: report.challenges,
      challengePriority: report.challengePriority,
    },
    files: record.files.map(presentFile),
    reviewers: record.reviewerIds.map(person),
    history: historyOf(report, record.reviews, person),
    can: {
      edit: canEdit(viewer, facts),
      withdraw: canWithdraw(viewer, facts),
      addActivity: canAddActivity(viewer, facts),
      writeEndOfDay: canFillIn(viewer, facts),
      addFiles: canAddFiles(viewer, facts),
      removeFiles: canRemoveFiles(viewer, facts),
      send: canSend(viewer, facts),
      review: canReview(viewer, facts),
      changeReviewers: canChangeReviewers(viewer, facts),
      reopen: canReopen(viewer, facts),
    },
    version: report.version,
  };
}
