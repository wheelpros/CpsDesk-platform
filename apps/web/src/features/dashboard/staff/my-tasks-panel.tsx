import { PAGE_SIZE, type MyTaskType, type MyWorkItem } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Card, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { TaskCell } from "../tasks/kinds/task-cell";
import { taskKey } from "../tasks/kinds/task-details";
import { TaskTypeBadge } from "../tasks/kinds/task-type-badge";
import { TaskTypeFilter } from "../tasks/kinds/task-type-filter";
import { DueCell, EmptyTasks } from "../tasks/task-cells";
import { TaskGroups } from "../tasks/task-groups";
import { TaskToolbar } from "../tasks/task-toolbar";
import type { TaskList } from "../tasks/use-task-list";
import { MyStatusCell } from "./my-status-cell";

interface MyTasksPanelProps {
  list: TaskList<MyWorkItem, MyTaskType>;
  /** Nothing is on this person at all, rather than nothing matching the filters. */
  isEmpty: boolean;
}

/** My tasks: what needs me, grouped by my own status. */
export function MyTasksPanel({ list, isEmpty }: MyTasksPanelProps) {
  const { t } = useTranslation();
  return (
    <Card aria-labelledby="my-tasks-title">
      <TaskToolbar
        title={<CardTitle id="my-tasks-title">{t("dashboard.myPanel.title")}</CardTitle>}
        typed={list.typed}
        onSearch={list.search}
        status={list.status}
        onStatus={list.setStatus}
        counts={list.counts}
        isFiltered={list.isFiltered}
        onClear={list.clear}
      >
        <TaskTypeFilter value={list.type} onChange={list.setType} />
      </TaskToolbar>
      {list.shown.length === 0 ? (
        <EmptyTasks text={t(isEmpty ? "dashboard.empty.mine" : "dashboard.empty.filtered")} />
      ) : (
        <TaskGroups
          groups={list.groups}
          counts={list.counts}
          keyOf={taskKey}
          columns={[
            { header: t("dashboard.columns.task"), cell: (item) => <TaskCell item={item} /> },
            {
              header: t("dashboard.columns.type"),
              className: "w-32",
              cell: (item) => <TaskTypeBadge type={item.type} />,
            },
            {
              header: t("dashboard.columns.due"),
              className: "w-40",
              cell: (item) => <DueCell dueDate={item.dueDate} overdue={item.overdue} />,
            },
            {
              header: t("dashboard.columns.myStatus"),
              className: "w-44",
              cell: (item) => <MyStatusCell item={item} />,
            },
          ]}
          card={(item) => (
            <>
              <TaskCell item={item} />
              <span className="flex flex-wrap items-center gap-2">
                <TaskTypeBadge type={item.type} />
                <DueCell dueDate={item.dueDate} overdue={item.overdue} />
              </span>
              <MyStatusCell item={item} wide />
            </>
          )}
        />
      )}
      <ListPager
        page={list.page}
        pageSize={PAGE_SIZE}
        total={list.shown.length}
        onPage={list.setPage}
        label={t("dashboard.pager.mine")}
      />
    </Card>
  );
}
