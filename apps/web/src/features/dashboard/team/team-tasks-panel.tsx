import { PAGE_SIZE, type MyTaskType, type TeamMember, type TeamWorkItem } from "@cpsdesk/contracts";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { DueCell, EmptyTasks, GroupLabel } from "../tasks/task-cells";
import {
  TaskCell,
  TaskTypeBadge,
  TaskTypeFilter,
  taskKey,
  taskSearchText,
  taskTypeOf,
} from "../tasks/task-kinds";
import type { FilterCounts, StatusGroup } from "../tasks/task-list";
import { TaskToolbar } from "../tasks/task-toolbar";
import { useTaskList } from "../tasks/use-task-list";
import { PeopleStack } from "./people-stack";
import { PersonFilter } from "./person-filter";
import { TeamStatusCell } from "./team-status-cell";

const statusOf = (item: TeamWorkItem) => item.status;

interface TeamTasksPanelProps {
  items: readonly TeamWorkItem[];
  people: readonly TeamMember[];
  person: string | null;
  onPerson: (person: string | null) => void;
}

/** Every task in scope, with who is on it, filtered by search, status, type and person. */
export function TeamTasksPanel({ items, people, person, onPerson }: TeamTasksPanelProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const { counts, shown, groups, page, setPage, ...list } = useTaskList<TeamWorkItem, MyTaskType>(
    items,
    { statusOf, typeOf: taskTypeOf, searchText: taskSearchText },
  );
  const choosePerson = (next: string | null) => {
    onPerson(next);
    setPage(1);
  };
  const Groups = isPhone ? PhoneGroups : TableGroups;

  return (
    <Card aria-labelledby="team-tasks-title">
      <CardHeader>
        <CardTitle id="team-tasks-title">{t("dashboard.teamPanel.title")}</CardTitle>
      </CardHeader>
      <TaskToolbar
        typed={list.typed}
        onSearch={list.search}
        status={list.status}
        onStatus={list.setStatus}
        counts={counts}
        isFiltered={list.isFiltered || Boolean(person)}
        onClear={() => {
          list.clear();
          onPerson(null);
        }}
      >
        <TaskTypeFilter value={list.type} onChange={list.setType} />
        <PersonFilter people={people} value={person} onChange={choosePerson} />
      </TaskToolbar>
      {shown.length === 0 ? (
        <EmptyTasks text={t("dashboard.empty.filtered")} />
      ) : (
        <Groups groups={groups} counts={counts} />
      )}
      <ListPager
        page={page}
        pageSize={PAGE_SIZE}
        total={shown.length}
        onPage={setPage}
        label={t("dashboard.pager.team")}
      />
    </Card>
  );
}

interface GroupsProps {
  groups: StatusGroup<TeamWorkItem>[];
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
          <TableHead className="w-56">{t("dashboard.columns.people")}</TableHead>
          <TableHead className="w-36">{t("dashboard.columns.due")}</TableHead>
          <TableHead className="w-40">{t("dashboard.columns.status")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map((group) => (
          <Fragment key={group.status}>
            <TableRow className="bg-canvas/60">
              <TableHead colSpan={5} scope="colgroup" className="py-2">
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
                <TableCell className="max-w-56">
                  <PeopleStack people={item.people} />
                </TableCell>
                <TableCell>
                  <DueCell dueDate={item.dueDate} overdue={item.overdue} />
                </TableCell>
                <TableCell>
                  <TeamStatusCell item={item} />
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
                  <PeopleStack people={item.people} />
                </span>
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <DueCell dueDate={item.dueDate} overdue={item.overdue} />
                  <TeamStatusCell item={item} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
