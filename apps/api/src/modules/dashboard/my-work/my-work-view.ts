import type { MyWork, MyWorkItem } from "@cpsdesk/contracts";
import { buildTrend } from "../trend/build-trend";
import type { AssignmentEventRow } from "../trend/assignment-history.repository";
import { timelinesBy } from "../trend/timeline";
import { byStatusThenDue, countByStatus, isOverdue, serverToday } from "../work-order";
import type { MyPhaseRow } from "./my-work.repository";

/**
 * My tasks: ordered by my own status, then by when they are due, with the
 * figures above them and how they moved over the last eight weeks.
 */
export function presentMyWork(
  rows: readonly MyPhaseRow[],
  history: readonly AssignmentEventRow[],
  now: Date,
): MyWork {
  const today = serverToday(now);
  const items: MyWorkItem[] = rows
    .map((row) => ({ ...row, overdue: isOverdue(row.myStatus, row.dueDate, today) }))
    .sort((a, b) => byStatusThenDue({ ...a, status: a.myStatus }, { ...b, status: b.myStatus }));
  const timelines = timelinesBy(history, (event) => event.phaseId);
  const tracked = rows.map((row) => ({
    dueDate: row.dueDate,
    statusAt: timelines.get(row.phaseId) ?? (() => undefined),
  }));
  return {
    items,
    counts: countByStatus(items.map((item) => item.myStatus)),
    overdue: items.filter((item) => item.overdue).length,
    projects: new Set(items.map((item) => item.projectId)).size,
    ...buildTrend(tracked, now),
  };
}
