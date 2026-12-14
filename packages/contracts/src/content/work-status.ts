import type { ContentWorkStatus } from "./replies";

export interface ContentAssignmentProgress {
  status: ContentWorkStatus;
  requireEstimate: boolean;
  estimateMinutes: number | null;
}

export function canSetContentStatus(part: ContentAssignmentProgress, next: ContentWorkStatus) {
  if (next === part.status) return true;
  if (next === "todo") return false;
  return part.status !== "todo" || next !== "done" || !needsContentEstimate(part);
}

export function needsContentEstimate(part: ContentAssignmentProgress) {
  return part.requireEstimate && part.estimateMinutes === null;
}
