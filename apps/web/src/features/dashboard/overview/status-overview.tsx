import { KpiRow, type KpiFigures } from "./kpi-row";
import { TaskStatusRing, type TaskStatusRingProps } from "./task-status-ring";

type StatusOverviewProps = KpiFigures & Omit<TaskStatusRingProps, "counts">;

/** The figures above a task list: tasks by status, beside four KPIs where there is room. */
export function StatusOverview({ status, onStatus, ...figures }: StatusOverviewProps) {
  return (
    <div className="mb-5.5 grid gap-4 xl:grid-cols-2">
      <TaskStatusRing counts={figures.counts} status={status} onStatus={onStatus} />
      <KpiRow {...figures} />
    </div>
  );
}
