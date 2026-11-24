import { PAGE_SIZE, type MyWorkItem } from "@cpsdesk/contracts";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { OwnStatusSelect } from "@/features/projects/own-status";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Card, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { DASHBOARD } from "../dashboard-queries";
import { StatusChips } from "../tasks/status-chips";
import { DueCell, EmptyTasks, GroupLabel, PhaseCell } from "../tasks/task-cells";
import {
  byFilter,
  filterCounts,
  groupByStatus,
  pageOf,
  type FilterCounts,
  type StatusGroup,
  type StatusFilter,
} from "../tasks/task-list";

const statusOf = (item: MyWorkItem) => item.myStatus;

/** My tasks: my phases grouped by my own status, which I change right here. */
export function MyTasksPanel({ items }: { items: readonly MyWorkItem[] }) {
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

  return (
    <Card aria-labelledby="my-tasks-title">
      <CardHeader className="items-center">
        <CardTitle id="my-tasks-title">{t("dashboard.myPanel.title")}</CardTitle>
        <StatusChips value={filter} onChange={choose} counts={counts} />
      </CardHeader>
      {shown.length === 0 ? (
        <EmptyTasks
          text={t(items.length === 0 ? "dashboard.empty.mine" : "dashboard.empty.filtered")}
        />
      ) : isPhone ? (
        <PhoneGroups groups={groups} counts={counts} />
      ) : (
        <TableGroups groups={groups} counts={counts} />
      )}
      <ListPager
        page={current.page}
        pageSize={PAGE_SIZE}
        total={shown.length}
        onPage={setPage}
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
          <TableHead>{t("dashboard.columns.phase")}</TableHead>
          <TableHead className="w-40">{t("dashboard.columns.due")}</TableHead>
          <TableHead className="w-44">{t("dashboard.columns.myStatus")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map((group) => (
          <Fragment key={group.status}>
            <TableRow className="bg-canvas/60">
              <TableHead colSpan={3} scope="colgroup" className="py-2">
                <GroupLabel status={group.status} count={counts[group.status]} />
              </TableHead>
            </TableRow>
            {group.rows.map((item) => (
              <TableRow key={item.phaseId}>
                <TableCell className="max-w-0">
                  <PhaseCell {...item} />
                </TableCell>
                <TableCell>
                  <DueCell dueDate={item.dueDate} overdue={item.overdue} />
                </TableCell>
                <TableCell>
                  <OwnStatusSelect
                    projectId={item.projectId}
                    phaseId={item.phaseId}
                    status={item.myStatus}
                    alsoRefresh={DASHBOARD}
                  />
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
              <li key={item.phaseId} className="grid gap-2.5 rounded-xl border border-line p-3">
                <PhaseCell {...item} />
                <DueCell dueDate={item.dueDate} overdue={item.overdue} />
                <OwnStatusSelect
                  projectId={item.projectId}
                  phaseId={item.phaseId}
                  status={item.myStatus}
                  alsoRefresh={DASHBOARD}
                  wide
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
