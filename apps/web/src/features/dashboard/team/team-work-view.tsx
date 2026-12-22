import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { teamWorkQuery } from "../dashboard-queries";
import { OverviewSkeleton } from "../overview/overview-skeleton";
import { TeamWork } from "./team-work";

/**
 * Team tasks, once they have loaded. Picking a person narrows the figures and
 * the list to that person's phases.
 */
export function TeamWorkView() {
  const [person, setPerson] = useState<string | null>(null);
  const work = useQuery(teamWorkQuery(person));
  if (work.isError && !work.data) return <LoadFailure error={work.error} />;
  if (!work.data) {
    return (
      <>
        <OverviewSkeleton />
        <LoadingRows />
      </>
    );
  }
  return (
    <div aria-busy={work.isFetching}>
      <TeamWork work={work.data} person={person} onPerson={setPerson} />
    </div>
  );
}
