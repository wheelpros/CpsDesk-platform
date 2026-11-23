import { Link } from "@tanstack/react-router";
import type { StaffProjectRow } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { buttonVariants } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { BucketBadge, Timeline } from "../project-labels";
import { ProjectRowMenu } from "./project-row-menu";

/** A table on wide screens; on a phone one card per project, its bucket beside the title. */
export function ProjectRows({ rows }: { rows: readonly StaffProjectRow[] }) {
  const isPhone = useIsPhone();
  return isPhone ? <RowCards rows={rows} /> : <RowTable rows={rows} />;
}

function RowTable({ rows }: { rows: readonly StaffProjectRow[] }) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("projects.columns.project")}</TableHead>
          <TableHead>{t("projects.columns.client")}</TableHead>
          <TableHead>{t("projects.columns.timeline")}</TableHead>
          <TableHead>
            <span className="sr-only">{t("projects.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-bold">
                  <bdi>{row.title}</bdi>
                </span>
                <BucketBadge bucket={row.bucket} />
              </span>
            </TableCell>
            <TableCell>
              <bdi>{row.client.name}</bdi>
            </TableCell>
            <TableCell className="text-ink-muted">
              <Timeline start={row.startDate} end={row.endDate} />
            </TableCell>
            <TableCell>
              <span className="flex items-center justify-end gap-1.5">
                <ViewLink row={row} />
                <ProjectRowMenu row={row} />
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RowCards({ rows }: { rows: readonly StaffProjectRow[] }) {
  return (
    <ul className="grid gap-2.5 px-4 pt-3 pb-4">
      {rows.map((row) => (
        <li key={row.id} className="grid gap-2 rounded-xl border border-line p-3.5">
          <span className="flex items-start justify-between gap-3">
            <span className="text-start text-[15px] font-bold">
              <bdi>{row.title}</bdi>
            </span>
            <BucketBadge bucket={row.bucket} />
          </span>
          <span className="text-start text-xs text-ink-muted">
            <bdi>{row.client.name}</bdi>
          </span>
          <span className="flex items-center justify-between gap-2 text-xs text-ink-muted">
            <Timeline start={row.startDate} end={row.endDate} />
            <span className="flex items-center gap-1.5">
              <ViewLink row={row} />
              <ProjectRowMenu row={row} />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function ViewLink({ row }: { row: StaffProjectRow }) {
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
