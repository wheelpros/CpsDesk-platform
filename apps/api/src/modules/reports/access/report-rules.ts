import type { activityReports } from "@cpsdesk/db";
import type { ReportViewer } from "./report-viewer";

/* Who may do what to a report, and when. Nothing here touches the database. */

type ReportRow = typeof activityReports.$inferSelect;

export type ReportFacts = Pick<ReportRow, "authorUserId" | "createdBy" | "status" | "startedAt"> & {
  /** The viewer is one of its reviewers. */
  isReviewer: boolean;
};

export const isOwnReport = (report: Pick<ReportFacts, "authorUserId" | "createdBy">) =>
  report.createdBy === report.authorUserId;

const isAuthor = (viewer: ReportViewer, report: ReportFacts) => report.authorUserId === viewer.id;

export const canCreateOwn = (viewer: ReportViewer) => viewer.holds.has("reports.self");
export const canRequest = (viewer: ReportViewer) => viewer.holds.has("reports.create");
export const canUseTemplates = (viewer: ReportViewer) => canCreateOwn(viewer) || canRequest(viewer);

/** Whoever requests reports reviews them too, without reports.review. */
export const mayReview = (viewer: Pick<ReportViewer, "holds">) =>
  viewer.holds.has("reports.review") || viewer.holds.has("reports.create");

export const canSeeTeam = (viewer: ReportViewer) =>
  mayReview(viewer) || viewer.holds.has("reports.view_all");

/** An own report answers to its author; a requested one to whoever asked, or the Director. */
function ownsPlan(viewer: ReportViewer, report: ReportFacts): boolean {
  if (isOwnReport(report)) return isAuthor(viewer, report);
  if (isAuthor(viewer, report)) return false;
  return canRequest(viewer) && (report.createdBy === viewer.id || viewer.isDirector);
}

export const canEdit = (viewer: ReportViewer, report: ReportFacts) =>
  report.status === "open" && ownsPlan(viewer, report);

/** A request can be taken back only before any work on it. */
export const canWithdraw = (viewer: ReportViewer, report: ReportFacts) =>
  canEdit(viewer, report) && (isOwnReport(report) || !report.startedAt);

export const canFillIn = (viewer: ReportViewer, report: ReportFacts) =>
  report.status === "open" && isAuthor(viewer, report);

export const canAddActivity = (viewer: ReportViewer, report: ReportFacts) =>
  canFillIn(viewer, report) && canCreateOwn(viewer);

/** Once a report is sent back, only the activities that need changes open again. */
export function canWorkOn(
  viewer: ReportViewer,
  report: ReportFacts,
  verdict: "approved" | "changes" | null,
): boolean {
  if (canFillIn(viewer, report)) return true;
  return isAuthor(viewer, report) && report.status === "returned" && verdict === "changes";
}

/** The requester's plan stays whole; the author takes back only what they added. */
export const canRemoveActivity = (
  viewer: ReportViewer,
  report: ReportFacts,
  activity: { addedByAuthor: boolean },
) => canFillIn(viewer, report) && (isOwnReport(report) || activity.addedByAuthor);

export const canAddFiles = (viewer: ReportViewer, report: ReportFacts) =>
  isAuthor(viewer, report) && report.status !== "reviewed";

/** What reviewers have seen stays with the report. */
export const canRemoveFiles = (viewer: ReportViewer, report: ReportFacts) =>
  canFillIn(viewer, report);

export const canSend = (viewer: ReportViewer, report: ReportFacts) =>
  isAuthor(viewer, report) && (report.status === "open" || report.status === "returned");

/** Nobody reviews their own report; the Director may review any other. */
export function canReview(viewer: ReportViewer, report: ReportFacts): boolean {
  if (report.status !== "sent" || isAuthor(viewer, report)) return false;
  return viewer.isDirector || (report.isReviewer && mayReview(viewer));
}

export const canChangeReviewers = (viewer: ReportViewer, report: ReportFacts) =>
  report.status !== "reviewed" && (ownsPlan(viewer, report) || viewer.isDirector);

export const canReopen = (viewer: ReportViewer, report: ReportFacts) =>
  viewer.isDirector && report.status === "reviewed";
