import type { MyWork, MyWorkItem } from "@cpsdesk/contracts";
import { byStatusThenDue, countByStatus, isOverdue } from "../work-order";
import type { MyPhaseRow } from "./my-work.repository";

/** My tasks: ordered by my own status, then by when they are due, with the figures above them. */
export function presentMyWork(rows: readonly MyPhaseRow[], today: string): MyWork {
  const items: MyWorkItem[] = rows
    .map((row) => ({ ...row, overdue: isOverdue(row.myStatus, row.dueDate, today) }))
    .sort((a, b) => byStatusThenDue({ ...a, status: a.myStatus }, { ...b, status: b.myStatus }));
  return {
    items,
    counts: countByStatus(items.map((item) => item.myStatus)),
    overdue: items.filter((item) => item.overdue).length,
    projects: new Set(items.map((item) => item.projectId)).size,
  };
}
