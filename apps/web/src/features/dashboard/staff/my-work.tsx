import type { MyTaskType, MyWork as MyWorkReply, MyWorkItem } from "@cpsdesk/contracts";
import { StatusOverview } from "../overview/status-overview";
import { taskSearchText, taskTypeOf } from "../tasks/kinds/task-details";
import { useMyTaskOrder } from "../tasks/use-my-task-order";
import { useTaskList } from "../tasks/use-task-list";
import { MyTasksPanel } from "./my-tasks-panel";

const statusOf = (item: MyWorkItem) => item.myStatus;

/** My figures, then the list of my tasks. The ring and the list share one status filter. */
export function MyWork({ work }: { work: MyWorkReply }) {
  const list = useTaskList<MyWorkItem, MyTaskType>(useMyTaskOrder(work.items), {
    statusOf,
    typeOf: taskTypeOf,
    searchText: taskSearchText,
  });
  return (
    <>
      <StatusOverview
        counts={work.counts}
        overdue={work.overdue}
        doneThisWeek={work.doneThisWeek}
        doneLastWeek={work.doneLastWeek}
        status={list.status}
        onStatus={list.setStatus}
      />
      <MyTasksPanel list={list} isEmpty={work.items.length === 0} />
    </>
  );
}
