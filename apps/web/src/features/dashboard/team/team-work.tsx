import type { MyTaskType, TeamWork as TeamWorkReply, TeamWorkItem } from "@cpsdesk/contracts";
import { StatusOverview } from "../overview/status-overview";
import { taskSearchText, taskTypeOf } from "../tasks/kinds/task-details";
import { useTaskList } from "../tasks/use-task-list";
import { TeamTasksPanel } from "./team-tasks-panel";

const statusOf = (item: TeamWorkItem) => item.status;

interface TeamWorkProps {
  work: TeamWorkReply;
  person: string | null;
  onPerson: (person: string | null) => void;
}

/** The team's figures, then every task. The ring and the list share one status filter. */
export function TeamWork({ work, person, onPerson }: TeamWorkProps) {
  const list = useTaskList<TeamWorkItem, MyTaskType>(work.items, {
    statusOf,
    typeOf: taskTypeOf,
    searchText: taskSearchText,
  });
  return (
    <>
      <StatusOverview
        counts={work.counts}
        overdue={work.counts.overdue}
        doneThisWeek={work.doneThisWeek}
        doneLastWeek={work.doneLastWeek}
        status={list.status}
        onStatus={list.setStatus}
      />
      <TeamTasksPanel list={list} people={work.people} person={person} onPerson={onPerson} />
    </>
  );
}
