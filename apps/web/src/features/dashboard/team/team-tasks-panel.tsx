import { PAGE_SIZE, type TeamMember, type TeamWorkItem } from "@cpsdesk/contracts";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { StatusChips } from "../tasks/status-chips";
import { DueCell, EmptyTasks, GroupLabel, PhaseCell } from "../tasks/task-cells";
import {
  byFilter,
  filterCounts,
  groupByStatus,
  pageOf,
  type FilterCounts,
  type StatusFilter,
  type StatusGroup,
} from "../tasks/task-list";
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

/** Every phase in scope, with who is on it, filtered by status and by person. */
export function TeamTasksPanel({ items, people, person, onPerson }: TeamTasksPanelProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const counts = filterCounts(items, statusOf);
  const shown = byFilter(items, filter, statusOf);
  const current = pageOf(shown, page);
  const groups = groupByStatus(current.rows, statusOf);
  const choose = (next: StatusFilter) => {
    setFilter(next);
    setPage(1);
  };
  const choosePerson = (next: string | null) => {
    onPerson(next);
    setPage(1);
  };
  const Groups = isPhone ? PhoneGroups : TableGroups;

  return (
    <Card aria-labelledby="team-tasks-title">
      <CardHeader className="items-center">
        <CardTitle id="team-tasks-title">{t("dashboard.teamPanel.title")}</CardTitle>
        <div className="flex w-full flex-wrap items-center gap-2 tablet:w-auto">
          <StatusChips value={filter} onChange={choose} counts={counts} />
          <PersonFilter people={people} value={person} onChange={choosePerson} />
        </div>
      </CardHeader>
      {shown.length === 0 ? (
        <EmptyTasks text={t("dashboard.empty.filtered")} />
      ) : (
        <Groups groups={groups} counts={counts} showProgress={!person} />
      )}
      <ListPager
        page={current.page}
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
  showProgress: boolean;
}

function TableGroups({ groups, counts, showProgress }: GroupsProps) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("dashboard.columns.phase")}</TableHead>
          <TableHead className="w-56">{t("dashboard.columns.people")}</TableHead>
          <TableHead className="w-36">{t("dashboard.columns.due")}</TableHead>
          <TableHead className="w-40">{t("dashboard.columns.status")}</TableHead>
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
              <TableRow key={item.phaseId}>
                <TableCell className="max-w-0">
                  <PhaseCell {...item} />
                </TableCell>
                <TableCell className="max-w-56">
                  <PeopleStack people={item.people} />
                </TableCell>
                <TableCell>
                  <DueCell dueDate={item.dueDate} overdue={item.overdue} />
                </TableCell>
                <TableCell>
                  <TeamStatusCell item={item} showProgress={showProgress} />
                </TableCell>
              </TableRow>
            ))}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}

function PhoneGroups({ groups, counts, showProgress }: GroupsProps) {
  return (
    <div className="grid gap-4 px-4 py-4">
      {groups.map((group) => (
        <section key={group.status} className="grid gap-2">
          <h3>
            <GroupLabel status={group.status} count={counts[group.status]} />
          </h3>
          <ul className="grid gap-2.5">
            {group.rows.map((item) => (
              <li key={item.phaseId} className="grid gap-2.5 rounded-xl border border-line p-3">
                <PhaseCell {...item} />
                <PeopleStack people={item.people} />
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <DueCell dueDate={item.dueDate} overdue={item.overdue} />
                  <TeamStatusCell item={item} showProgress={showProgress} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
