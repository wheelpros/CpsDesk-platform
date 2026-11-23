import { useQuery } from "@tanstack/react-query";
import { LoadFailure } from "@/features/projects/load-failure";
import { LoadingRows } from "@/features/projects/loading-rows";
import { OverviewSkeleton } from "../overview/overview-skeleton";
import { StatusOverview } from "../overview/status-overview";
import { myWorkQuery } from "../dashboard-queries";
import { MyTasksPanel } from "./my-tasks-panel";

/** My tasks: my figures, then the list of my phases. */
export function MyWorkView() {
  const work = useQuery(myWorkQuery);
  if (work.isError && !work.data) return <LoadFailure error={work.error} />;
  if (!work.data) {
    return (
      <>
        <OverviewSkeleton />
        <LoadingRows />
      </>
    );
  }
  const { items, counts, overdue, projects } = work.data;
  return (
    <>
      <StatusOverview scope="mine" counts={counts} overdue={overdue} projects={projects} />
      <MyTasksPanel items={items} />
    </>
  );
}
