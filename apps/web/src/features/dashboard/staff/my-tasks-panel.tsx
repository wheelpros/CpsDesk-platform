import { PAGE_SIZE, type MyTaskType, type MyWorkItem } from "@cpsdesk/contracts";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { ContentStatusAnchor } from "../tasks/content-status-anchor";
import { TaskCell } from "../tasks/kinds/task-cell";
import { taskKey, taskSearchText, taskTypeOf } from "../tasks/kinds/task-details";
import { TaskTypeBadge } from "../tasks/kinds/task-type-badge";
import { TaskTypeFilter } from "../tasks/kinds/task-type-filter";
import { DueCell, EmptyTasks } from "../tasks/task-cells";
import { TaskGroups } from "../tasks/task-groups";
import { TaskToolbar } from "../tasks/task-toolbar";
import { useMyTaskOrder } from "../tasks/use-my-task-order";
import { useTaskList } from "../tasks/use-task-list";
import { MyStatusCell } from "./my-status-cell";

const statusOf = (item: MyWorkItem) => item.myStatus;

/** My tasks: what needs me, grouped by my own status. All but a report's changes right here. */
export function MyTasksPanel({ items }: { items: readonly MyWorkItem[] }) {
  const { t } = useTranslation();
  const activePost = useRef<string | null>(null);
  const list = useTaskList<MyWorkItem, MyTaskType>(useMyTaskOrder(items), {
    statusOf,
    typeOf: taskTypeOf,
    searchText: taskSearchText,
  });

  function statusCell(item: MyWorkItem, wide = false) {
    const control = <MyStatusCell item={item} wide={wide} />;
    return item.type === "content" ? (
      <ContentStatusAnchor postId={item.postId} active={activePost}>
        {control}
      </ContentStatusAnchor>
    ) : (
      control
    );
  }

  return (
    <Card
      aria-labelledby="my-tasks-title"
      onFocusCapture={() => {
        activePost.current = null;
      }}
    >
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
        <EmptyTasks
          text={t(items.length === 0 ? "dashboard.empty.mine" : "dashboard.empty.filtered")}
        />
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
              cell: statusCell,
            },
          ]}
          card={(item) => (
            <>
              <TaskCell item={item} />
              <span className="flex flex-wrap items-center gap-2">
                <TaskTypeBadge type={item.type} />
                <DueCell dueDate={item.dueDate} overdue={item.overdue} />
              </span>
              {statusCell(item, true)}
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
