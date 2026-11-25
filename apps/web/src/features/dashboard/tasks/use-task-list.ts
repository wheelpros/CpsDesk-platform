import type { AssignmentStatus } from "@cpsdesk/contracts";
import { useState } from "react";
import { byFilter, filterCounts, groupByStatus, pageOf, type StatusFilter } from "./task-list";

/** A task list's status filter and page, and the rows they leave. */
export function useTaskList<T>(items: readonly T[], statusOf: (item: T) => AssignmentStatus) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const counts = filterCounts(items, statusOf);
  const shown = byFilter(items, filter, statusOf);
  const current = pageOf(shown, page);
  const groups = groupByStatus(current.rows, statusOf);
  const choose = (next: StatusFilter) => {
    setFilter(next);
    setPage(1);
  };
  return { filter, choose, counts, shown, groups, page: current.page, setPage };
}
