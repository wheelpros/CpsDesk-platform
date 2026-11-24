import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LoadFailure } from "@/features/projects/load-failure";
import { LoadingRows } from "@/features/projects/loading-rows";
import { teamWorkQuery } from "../dashboard-queries";
import { OverviewSkeleton } from "../overview/overview-skeleton";
import { StatusOverview } from "../overview/status-overview";
import { NeedsAttention } from "./needs-attention";
import { TeamTasksPanel } from "./team-tasks-panel";

/**
 * Team tasks: the team's figures, what needs attention, then every phase.
 * Picking a person narrows the figures and the list to that person's phases.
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
  const { items, counts, unassigned, people, trend, doneThisWeek, doneLastWeek } = work.data;
  return (
    <div aria-busy={work.isFetching}>
      <StatusOverview
        counts={counts}
        overdue={counts.overdue}
        trend={trend}
        doneThisWeek={doneThisWeek}
        doneLastWeek={doneLastWeek}
      />
      <NeedsAttention phases={unassigned} />
      <TeamTasksPanel items={items} people={people} person={person} onPerson={setPerson} />
    </div>
  );
}
