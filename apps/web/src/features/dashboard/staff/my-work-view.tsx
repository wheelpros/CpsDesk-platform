import { useQuery } from "@tanstack/react-query";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { OverviewSkeleton } from "../overview/overview-skeleton";
import { myWorkQuery } from "../dashboard-queries";
import { MyWork } from "./my-work";

/** My tasks, once they have loaded. */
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
  return <MyWork work={work.data} />;
}
