import { Link, type LinkProps } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Badge } from "@/shared/ui/badge";
import { buttonVariants } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";

export interface ClientRow {
  id: string;
  company: string;
  email: string | null;
  status: "approved" | "pending";
  date: string;
  link: LinkProps;
}

interface ClientRowsProps {
  rows: readonly ClientRow[];
  /** "Registered" for sign-ups, "Created at" for clients. */
  dateHeading: string;
}

/**
 * The original portal's client rows: a table on wide screens, and on a phone
 * one card per row, with company and email at the start, the status pill
 * opposite, and the date beside View underneath.
 */
export function ClientRows({ rows, dateHeading }: ClientRowsProps) {
  const isPhone = useIsPhone();
  return isPhone ? <RowCards rows={rows} /> : <RowTable rows={rows} dateHeading={dateHeading} />;
}

function RowTable({ rows, dateHeading }: ClientRowsProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("clients.columns.client")}</TableHead>
          <TableHead>{t("clients.columns.email")}</TableHead>
          <TableHead>{t("clients.columns.status")}</TableHead>
          <TableHead>{dateHeading}</TableHead>
          <TableHead>{t("clients.columns.actions")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="font-bold">
              <bdi>{row.company}</bdi>
            </TableCell>
            <TableCell>{row.email ? <span dir="ltr">{row.email}</span> : "—"}</TableCell>
            <TableCell>
              <StatusBadge status={row.status} />
            </TableCell>
            <TableCell className="text-ink-muted tabular-nums">{formatDate(row.date)}</TableCell>
            <TableCell>
              <ViewLink row={row} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function RowCards({ rows }: { rows: readonly ClientRow[] }) {
  const formatDate = useFormatDate();
  return (
    <ul className="grid gap-2.5 px-4 pt-1 pb-4">
      {rows.map((row) => (
        <li
          key={row.id}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl border border-line p-3.5"
        >
          <span className="text-start text-[15px] font-bold">
            <bdi>{row.company}</bdi>
          </span>
          <StatusBadge status={row.status} className="row-span-2 self-start" />
          <span className="text-start text-xs break-all text-ink-muted">
            {row.email ? <span dir="ltr">{row.email}</span> : "—"}
          </span>
          <span className="mt-2.5 text-xs text-ink-muted tabular-nums">{formatDate(row.date)}</span>
          <ViewLink row={row} className="mt-2.5" />
        </li>
      ))}
    </ul>
  );
}

function StatusBadge({ status, className }: { status: ClientRow["status"]; className?: string }) {
  const { t } = useTranslation();
  return (
    <Badge variant={status === "approved" ? "success" : "warn"} className={className}>
      {t(`clients.status.${status}`)}
    </Badge>
  );
}

function ViewLink({ row, className }: { row: ClientRow; className?: string }) {
  const { t } = useTranslation();
  return (
    <Link
      {...row.link}
      aria-label={t("clients.viewClient", { name: row.company })}
      className={buttonVariants({ size: "sm", className })}
    >
      {t("clients.view")}
    </Link>
  );
}
