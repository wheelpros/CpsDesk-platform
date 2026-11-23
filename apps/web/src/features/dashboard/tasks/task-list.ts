import { PAGE_SIZE, type AssignmentStatus } from "@cpsdesk/contracts";
import { STATUSES } from "../status-tone";

/*
 * The dashboard's task lists are small enough to arrive whole, so the status
 * filter and the pages work on the list the server already ordered.
 */

export type StatusFilter = "all" | AssignmentStatus;

export interface FilterCounts {
  all: number;
  todo: number;
  in_progress: number;
  done: number;
}

export function filterCounts<T>(
  items: readonly T[],
  statusOf: (item: T) => AssignmentStatus,
): FilterCounts {
  const counts: FilterCounts = { all: items.length, todo: 0, in_progress: 0, done: 0 };
  for (const item of items) counts[statusOf(item)]++;
  return counts;
}

export function byFilter<T>(
  items: readonly T[],
  filter: StatusFilter,
  statusOf: (item: T) => AssignmentStatus,
): T[] {
  return filter === "all" ? [...items] : items.filter((item) => statusOf(item) === filter);
}

export const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));

/** One page of ten; a page past the end shows the last one. */
export function pageOf<T>(items: readonly T[], page: number): { rows: T[]; page: number } {
  const shown = Math.min(Math.max(page, 1), pageCount(items.length));
  return { rows: items.slice((shown - 1) * PAGE_SIZE, shown * PAGE_SIZE), page: shown };
}

export interface StatusGroup<T> {
  status: AssignmentStatus;
  rows: T[];
}

/** A page's rows under their status, in New, In progress, Done order, leaving out empty ones. */
export function groupByStatus<T>(
  rows: readonly T[],
  statusOf: (item: T) => AssignmentStatus,
): StatusGroup<T>[] {
  return STATUSES.map((status) => ({
    status,
    rows: rows.filter((row) => statusOf(row) === status),
  })).filter((group) => group.rows.length > 0);
}
