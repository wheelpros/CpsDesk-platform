import type { AssignmentStatus } from "@cpsdesk/contracts";
import { useState } from "react";
import { pageOf } from "@/shared/lib/page-of";
import { byFilter, filterCounts, groupByStatus } from "./task-list";

interface TaskListOptions<T, K extends string> {
  statusOf: (item: T) => AssignmentStatus;
  /** The words a search looks through. */
  searchText: (item: T) => string;
  /** The item's kind, where the list mixes kinds. */
  typeOf?: (item: T) => K;
}

export type TaskList<T, K extends string> = ReturnType<typeof useTaskList<T, K>>;

/**
 * A task list's search, type and status filters and its page, and the rows
 * they leave. Status counts follow the search and type, so they add up to
 * what the list can show.
 */
export function useTaskList<T, K extends string = never>(
  items: readonly T[],
  { statusOf, searchText, typeOf }: TaskListOptions<T, K>,
) {
  const [status, setStatus] = useState<AssignmentStatus | null>(null);
  const [type, setType] = useState<K | null>(null);
  const [typed, setTyped] = useState("");
  const [page, setPage] = useState(1);
  const q = typed.trim().toLocaleLowerCase();
  const narrowed = items.filter(
    (item) =>
      (!type || typeOf?.(item) === type) &&
      (!q || searchText(item).toLocaleLowerCase().includes(q)),
  );
  const counts = filterCounts(narrowed, statusOf);
  const shown = byFilter(narrowed, status ?? "all", statusOf);
  const current = pageOf(shown, page);
  const firstPage =
    <V>(set: (value: V) => void) =>
    (value: V) => {
      set(value);
      setPage(1);
    };
  return {
    status,
    setStatus: firstPage(setStatus),
    type,
    setType: firstPage(setType),
    typed,
    search: firstPage(setTyped),
    isFiltered: Boolean(status || type || q),
    clear: () => {
      setStatus(null);
      setType(null);
      setTyped("");
      setPage(1);
    },
    counts,
    shown,
    groups: groupByStatus(current.rows, statusOf),
    page: current.page,
    setPage,
  };
}
