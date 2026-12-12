import { PAGE_SIZE, type MyTaskType, type TeamMember, type TeamWorkItem } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Card, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { TaskCell } from "../tasks/kinds/task-cell";
import { taskKey, taskSearchText, taskTypeOf } from "../tasks/kinds/task-details";
import { TaskTypeBadge } from "../tasks/kinds/task-type-badge";
import { TaskTypeFilter } from "../tasks/kinds/task-type-filter";
import { DueCell, EmptyTasks } from "../tasks/task-cells";
import { TaskGroups } from "../tasks/task-groups";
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
  const { counts, shown, groups, page, setPage, ...list } = useTaskList<TeamWorkItem, MyTaskType>(
    items,
    { statusOf, typeOf: taskTypeOf, searchText: taskSearchText },
  );
  const choosePerson = (next: string | null) => {
    onPerson(next);
    setPage(1);
  };

  return (
    <Card aria-labelledby="team-tasks-title">
      <TaskToolbar
        title={<CardTitle id="team-tasks-title">{t("dashboard.teamPanel.title")}</CardTitle>}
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
        <TaskGroups
          groups={groups}
          counts={counts}
          keyOf={taskKey}
          columns={[
            { header: t("dashboard.columns.task"), cell: (item) => <TaskCell item={item} /> },
            {
              header: t("dashboard.columns.type"),
              className: "w-32",
              cell: (item) => <TaskTypeBadge type={item.type} />,
            },
            {
              header: t("dashboard.columns.people"),
              className: "w-56",
              cellClassName: "max-w-56",
              cell: (item) => <PeopleStack people={item.people} />,
            },
            {
              header: t("dashboard.columns.due"),
              className: "w-36",
              cell: (item) => <DueCell dueDate={item.dueDate} overdue={item.overdue} />,
            },
            {
              header: t("dashboard.columns.status"),
              className: "w-40",
              cell: (item) => <TeamStatusCell item={item} />,
            },
          ]}
          card={(item) => (
            <>
              <TaskCell item={item} />
              <span className="flex flex-wrap items-center gap-2">
                <TaskTypeBadge type={item.type} />
                <PeopleStack people={item.people} />
              </span>
              <span className="flex flex-wrap items-center justify-between gap-2">
                <DueCell dueDate={item.dueDate} overdue={item.overdue} />
                <TeamStatusCell item={item} />
              </span>
            </>
          )}
        />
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
