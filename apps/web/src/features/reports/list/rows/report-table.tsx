import type { ReportRow } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { DueDate } from "../../common/due-date";
import { PersonCell } from "../../common/person-name";
import { ReportBadges } from "../../common/report-badges";
import { ReportSource } from "../../common/report-source";
import { ProgressBar } from "./progress-bar";
import { ReportRowMenu } from "./report-row-menu";
import type { ReportRowsProps } from "./report-rows";

export function ReportTable({ groups, withPeople = false }: ReportRowsProps) {
  const { t } = useTranslation();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("reports.columns.report")}</TableHead>
          {withPeople && <TableHead>{t("reports.columns.person")}</TableHead>}
          <TableHead>{t("reports.columns.due")}</TableHead>
          <TableHead>{t("reports.columns.done")}</TableHead>
          <TableHead>{t("reports.columns.status")}</TableHead>
          <TableHead>
            <span className="sr-only">{t("reports.columns.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {groups.map((group) => (
          <Fragment key={group.id}>
            {group.title && (
              <TableRow>
                <TableHead
                  scope="colgroup"
                  colSpan={withPeople ? 6 : 5}
                  className="bg-canvas text-start font-bold text-ink"
                >
                  {group.title}
                </TableHead>
              </TableRow>
            )}
            {group.reports.map((report) => (
              <ReportTableRow key={report.id} report={report} withPeople={withPeople} />
            ))}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}

function ReportTableRow({ report, withPeople }: { report: ReportRow; withPeople: boolean }) {
  return (
    <TableRow>
      <TableCell>
        <span className="grid min-w-0 gap-0.5">
          <Link
            to="/activity-reports/$id"
            params={{ id: report.id }}
            className="font-bold underline-offset-4 hover:underline focus-visible:underline"
          >
            <bdi>{report.title}</bdi>
          </Link>
          <span className="text-xs text-ink-muted">
            <ReportSource report={report} />
          </span>
        </span>
      </TableCell>
      {withPeople && (
        <TableCell>
          <PersonCell person={report.author} />
        </TableCell>
      )}
      <TableCell>
        <DueDate report={report} />
      </TableCell>
      <TableCell>
        <ProgressBar {...report.progress} />
      </TableCell>
      <TableCell>
        <ReportBadges report={report} withHelp={withPeople} />
      </TableCell>
      <TableCell>
        <span className="flex justify-end">
          <ReportRowMenu report={report} />
        </span>
      </TableCell>
    </TableRow>
  );
}
