import type { WorkTrend } from "@cpsdesk/contracts";
import type { StatusAt } from "./timeline";
import { trendPoints } from "./weeks";

export interface TrackedTask {
  statusAt: StatusAt;
  dueDate: string | null;
}

export interface TrendFigures {
  trend: WorkTrend;
  doneThisWeek: number;
  doneLastWeek: number;
}

/**
 * Eight weekly points rebuilt from the tasks' histories: how many were open,
 * in progress and overdue at each week's end, and how many were finished
 * during each week. The last point is now, so it matches today's figures.
 */
export function buildTrend(tasks: readonly TrackedTask[], now: Date, today: string): TrendFigures {
  const trend: WorkTrend = { weeks: [], open: [], inProgress: [], done: [], overdue: [] };
  for (const point of trendPoints(now, today)) {
    const at = tasks.map((task) => ({ task, status: task.statusAt(point.at) }));
    trend.weeks.push(point.day);
    trend.open.push(at.filter((t) => t.status === "todo" || t.status === "in_progress").length);
    trend.inProgress.push(at.filter((t) => t.status === "in_progress").length);
    trend.overdue.push(
      at.filter(
        ({ task, status }) =>
          status !== undefined &&
          status !== "done" &&
          task.dueDate !== null &&
          task.dueDate < point.day,
      ).length,
    );
    trend.done.push(
      at.filter(
        ({ task, status }) =>
          status === "done" && task.statusAt(new Date(point.weekStart.getTime() - 1)) !== "done",
      ).length,
    );
  }
  return {
    trend,
    doneThisWeek: trend.done.at(-1) ?? 0,
    doneLastWeek: trend.done.at(-2) ?? 0,
  };
}
