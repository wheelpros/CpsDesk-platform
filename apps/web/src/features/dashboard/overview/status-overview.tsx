import { KpiRow, type KpiFigures } from "./kpi-row";
import { StatusBar } from "./status-bar";

/** The figures above a task list: four KPIs with their trends, then tasks by status. */
export function StatusOverview(figures: KpiFigures) {
  return (
    <div className="mb-5.5 grid gap-4">
      <KpiRow {...figures} />
      <StatusBar counts={figures.counts} />
    </div>
  );
}
