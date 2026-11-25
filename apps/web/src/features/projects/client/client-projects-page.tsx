import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ClientProjectRow } from "@cpsdesk/contracts";
import { CalendarClock, CircleCheck, FolderKanban, Search, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { buttonVariants } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { ListPager } from "@/shared/ui/list-pager";
import { PageHeader } from "@/shared/ui/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { ProjectsEmpty } from "../list/projects-empty";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { StatusPill, Timeline } from "../project-labels";
import { clientProjectPageQuery } from "../projects-queries";
import { StatTiles } from "../stat-tiles";

/** A client's projects, as the original user-projects.html. Read-only. */
export function ClientProjectsPage() {
  const { t } = useTranslation();
  const [typed, setTyped] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebouncedValue(typed.trim());
  useEffect(() => setPage(1), [q]);
  const projects = useQuery(clientProjectPageQuery({ page, q }));
  const stats = projects.data?.stats;

  return (
    <section>
      <PageHeader title={t("nav.projects")} description={t("projects.clientView.subtitle")} />
      {projects.isError && !projects.data ? (
        <p role="alert" className="rounded-panel bg-surface px-6 py-10 text-center text-danger">
          {t("errors.loadFailed")}
        </p>
      ) : (
        <>
          <StatTiles
            label={t("projects.tiles.label")}
            tiles={[
              { label: t("projects.tiles.total"), value: stats?.total ?? "—", icon: FolderKanban },
              { label: t("projects.tiles.active"), value: stats?.active ?? "—", icon: Timer },
              {
                label: t("projects.tiles.completed"),
                value: stats?.completed ?? "—",
                icon: CircleCheck,
              },
              {
                label: t("projects.tiles.upcoming"),
                value: stats?.upcoming ?? "—",
                icon: CalendarClock,
              },
            ]}
          />
          <Card aria-labelledby="client-projects">
            <h2 id="client-projects" className="sr-only">
              {t("nav.projects")}
            </h2>
            <div className="border-b border-line px-4 py-3.5 tablet:px-6">
              <Input
                type="search"
                icon={Search}
                dir="auto"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                placeholder={t("projects.clientView.search")}
                aria-label={t("projects.clientView.search")}
              />
            </div>
            <div aria-busy={projects.isFetching} aria-live="polite">
              {projects.isPending && <LoadingRows />}
              {projects.data?.items.length === 0 && (
                <ProjectsEmpty filtered={Boolean(q)} onClear={() => setTyped("")} />
              )}
              {projects.data && projects.data.items.length > 0 && (
                <Rows rows={projects.data.items} />
              )}
            </div>
            {projects.data && (
              <ListPager
                page={projects.data.page}
                pageSize={projects.data.pageSize}
                total={projects.data.total}
                onPage={setPage}
                label={t("nav.projects")}
              />
            )}
          </Card>
        </>
      )}
    </section>
  );
}

function Rows({ rows }: { rows: readonly ClientProjectRow[] }) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  if (isPhone) {
    return (
      <ul className="grid gap-2.5 px-4 pt-3 pb-4">
        {rows.map((row) => (
          <li key={row.id} className="grid gap-2 rounded-xl border border-line p-3.5">
            <span className="flex items-start justify-between gap-3">
              <bdi className="text-start text-[15px] font-bold">{row.title}</bdi>
              <StatusPill status={row.status} />
            </span>
            <span className="flex items-center justify-between gap-2 text-xs text-ink-muted">
              <Timeline start={row.startDate} end={row.endDate} />
              <ViewLink row={row} />
            </span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("projects.columns.project")}</TableHead>
          <TableHead>{t("projects.columns.status")}</TableHead>
          <TableHead>{t("projects.columns.timeline")}</TableHead>
          <TableHead>
            <span className="sr-only">{t("projects.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="font-bold">
              <bdi>{row.title}</bdi>
            </TableCell>
            <TableCell>
              <StatusPill status={row.status} />
            </TableCell>
            <TableCell className="text-ink-muted">
              <Timeline start={row.startDate} end={row.endDate} />
            </TableCell>
            <TableCell className="text-end">
              <ViewLink row={row} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function ViewLink({ row }: { row: ClientProjectRow }) {
  const { t } = useTranslation();
  return (
    <Link
      to="/projects/$id"
      params={{ id: row.id }}
      aria-label={t("projects.viewNamed", { name: row.title })}
      className={buttonVariants({ size: "sm" })}
    >
      {t("projects.view")}
    </Link>
  );
}
