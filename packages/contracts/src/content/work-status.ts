import type { ContentWorkStatus } from "./replies";

export interface ContentAssignmentProgress {
  status: ContentWorkStatus;
  requireEstimate: boolean;
  estimateMinutes: number | null;
}

/** Work moves on or reopens, but never goes back to "to do". */
export function canSetContentStatus(
  part: Pick<ContentAssignmentProgress, "status">,
  next: ContentWorkStatus,
) {
  return next === part.status || next !== "todo";
}

/** A requested estimate comes before the work starts, or is finished without being started. */
export function needsContentEstimate(
  part: Omit<ContentAssignmentProgress, "status">,
  next: ContentWorkStatus,
) {
  return next !== "todo" && part.requireEstimate && part.estimateMinutes === null;
}
