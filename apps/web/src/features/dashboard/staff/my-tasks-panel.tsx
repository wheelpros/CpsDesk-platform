import { MY_TASK_TYPES, PAGE_SIZE, type MyTaskType, type MyWorkItem } from "@cpsdesk/contracts";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { FilterSelect } from "@/shared/ui/filter-select";
import { ListPager } from "@/shared/ui/list-pager";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { DueCell, EmptyTasks, GroupLabel } from "../tasks/task-cells";
import type { FilterCounts, StatusGroup } from "../tasks/task-list";
import { TaskToolbar } from "../tasks/task-toolbar";
import { useTaskList } from "../tasks/use-task-list";
import { MyStatusCell, TaskCell, TaskTypeBadge, taskKey, taskSearchText } from "./my-task-cells";

const statusOf = (item: MyWorkItem) => item.myStatus;
const typeOf = (item: MyWorkItem) => item.type;

/** My tasks: my phases, posts and new leads, grouped by my own status, which I change right here. */
export function MyTasksPanel({ items }: { items: readonly MyWorkItem[] }) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const list = useTaskList<MyWorkItem, MyTaskType>(items, {
    statusOf,
    typeOf,
    searchText: taskSearchText,
  });
  const Groups = isPhone ? PhoneGroups : TableGroups;

  return (
    <Card aria-labelledby="my-tasks-title">
      <CardHeader>
        <CardTitle id="my-tasks-title">{t("dashboard.myPanel.title")}</CardTitle>
      </CardHeader>
      <TaskToolbar
        typed={list.typed}
        onSearch={list.search}
        status={list.status}
        onStatus={list.setStatus}
        counts={list.counts}
        isFiltered={list.isFiltered}
        onClear={list.clear}
      >
        <FilterSelect
          label={t("dashboard.filters.type")}
          allLabel={t("dashboard.filters.anyType")}
          value={list.type}
          onChange={list.setType}
          options={MY_TASK_TYPES.map((value) => ({
            value,
            label: t(`dashboard.type.${value}`),
          }))}
        />
      </TaskToolbar>
      {list.shown.length === 0 ? (
        <EmptyTasks
          text={t(items.length === 0 ? "dashboard.empty.mine" : "dashboard.empty.filtered")}
        />
      ) : (
        <Groups groups={list.groups} counts={list.counts} />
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

interface GroupsProps {
  groups: StatusGroup<MyWorkItem>[];
  counts: FilterCounts;
}

function TableGroups({ groups, counts }: GroupsProps) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("dashboard.columns.task")}</TableHead>
          <TableHead className="w-32">{t("dashboard.columns.type")}</TableHead>
          <TableHead className="w-40">{t("dashboard.columns.due")}</TableHead>
          <TableHead className="w-44">{t("dashboard.columns.myStatus")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map((group) => (
          <Fragment key={group.status}>
            <TableRow className="bg-canvas/60">
              <TableHead colSpan={4} scope="colgroup" className="py-2">
                <GroupLabel status={group.status} count={counts[group.status]} />
              </TableHead>
            </TableRow>
            {group.rows.map((item) => (
              <TableRow key={taskKey(item)}>
                <TableCell className="max-w-0">
                  <TaskCell item={item} />
                </TableCell>
                <TableCell>
                  <TaskTypeBadge type={item.type} />
                </TableCell>
                <TableCell>
                  <DueCell dueDate={item.dueDate} overdue={item.overdue} />
                </TableCell>
                <TableCell>
                  <MyStatusCell item={item} />
                </TableCell>
              </TableRow>
            ))}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}

function PhoneGroups({ groups, counts }: GroupsProps) {
  return (
    <div className="grid gap-4 px-4 py-4">
      {groups.map((group) => (
        <section key={group.status} className="grid gap-2">
          <h3>
            <GroupLabel status={group.status} count={counts[group.status]} />
          </h3>
          <ul className="grid gap-2.5">
            {group.rows.map((item) => (
              <li key={taskKey(item)} className="grid gap-2.5 rounded-xl border border-line p-3">
                <TaskCell item={item} />
                <span className="flex flex-wrap items-center gap-2">
                  <TaskTypeBadge type={item.type} />
                  <DueCell dueDate={item.dueDate} overdue={item.overdue} />
                </span>
                <MyStatusCell item={item} wide />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
