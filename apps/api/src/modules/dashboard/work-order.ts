import type { AssignmentStatus, StatusCounts } from "@cpsdesk/contracts";

/*
 * How the dashboard orders and counts phases, mine and the team's alike:
 * New, then In progress, then Done; within each, the soonest due first and
 * undated ones last.
 */

const STATUS_RANK: Record<AssignmentStatus, number> = { todo: 0, in_progress: 1, done: 2 };

export interface Ordered {
  status: AssignmentStatus;
  dueDate: string | null;
  title: string;
}

export function byStatusThenDue(a: Ordered, b: Ordered): number {
  return (
    STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
    compareDue(a.dueDate, b.dueDate) ||
    a.title.localeCompare(b.title)
  );
}

function compareDue(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a < b ? -1 : 1;
}

/** Not done, and its due day has passed. */
export const isOverdue = (status: AssignmentStatus, dueDate: string | null, today: string) =>
  status !== "done" && dueDate !== null && dueDate < today;

export function countByStatus(statuses: readonly AssignmentStatus[]): StatusCounts {
  const counts: StatusCounts = { todo: 0, in_progress: 0, done: 0 };
  for (const status of statuses) counts[status]++;
  return counts;
}
