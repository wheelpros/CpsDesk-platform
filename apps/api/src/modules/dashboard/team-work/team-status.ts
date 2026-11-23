import type { AssignmentStatus } from "@cpsdesk/contracts";

/**
 * Where a phase stands for the team, as the original portal decided it
 * (teamDashboardItems): done when everyone on it is done, in progress once
 * anyone has started, New otherwise. A complete phase is always done, and
 * with nobody on it the phase's own flag alone decides.
 */
export function teamStatus(
  people: readonly AssignmentStatus[],
  isComplete: boolean,
): AssignmentStatus {
  if (isComplete) return "done";
  if (!people.length) return "todo";
  if (people.every((status) => status === "done")) return "done";
  if (people.some((status) => status !== "todo")) return "in_progress";
  return "todo";
}
