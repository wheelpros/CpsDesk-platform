import type { MyWork, MyWorkItem } from "@cpsdesk/contracts";
import { myReportItems } from "../reports/my-reports";
import { buildTrend } from "../trend/build-trend";
import { timelinesBy } from "../trend/timeline";
import { byStatusThenDue, countByStatus, isOverdue } from "../work-order";
import type { MyTaskRows } from "./my-work.repository";

/**
 * My tasks: phases, posts, new leads and reports together, ordered by my own status,
 * then by when they are due, with the figures above them. The eight-week
 * trend follows phases, the only work with a recorded history.
 */
export function presentMyWork(
  { phases, posts, leads, reports, history }: MyTaskRows,
  now: Date,
  today: string,
): MyWork {
  const dated = (row: { myStatus: MyWorkItem["myStatus"]; dueDate: string | null }) => ({
    overdue: isOverdue(row.myStatus, row.dueDate, today),
  });
  const items: MyWorkItem[] = [
    ...phases.map((row) => ({ type: "phase" as const, ...row, ...dated(row) })),
    ...posts.map((row) => ({ type: "content" as const, ...row, ...dated(row) })),
    ...leads.map((row) => ({
      type: "inquiry" as const,
      ...row,
      dueDate: null,
      myStatus: "todo" as const,
      overdue: false,
    })),
    ...myReportItems(reports),
  ].sort((a, b) => byStatusThenDue({ ...a, status: a.myStatus }, { ...b, status: b.myStatus }));
  const timelines = timelinesBy(history, (event) => event.phaseId);
  const tracked = phases.map((row) => ({
    dueDate: row.dueDate,
    statusAt: timelines.get(row.phaseId) ?? (() => undefined),
  }));
  return {
    items,
    counts: countByStatus(items.map((item) => item.myStatus)),
    overdue: items.filter((item) => item.overdue).length,
    projects: new Set(phases.map((row) => row.projectId)).size,
    ...buildTrend(tracked, now, today),
  };
}
