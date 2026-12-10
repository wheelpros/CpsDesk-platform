import type { ReportRow } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { TableCell, TableRow } from "@/shared/ui/table";
import { ReportBadges } from "../../common/badges/report-badges";
import { DueDate } from "../../common/due-date";
import { ReportSource } from "../../common/report-source";
import { PersonCell } from "../../people/person-cell";
import { ProgressBar } from "./progress-bar";
import { ReportRowMenu } from "./report-row-menu";

export function ReportTableRow({ report, withPeople }: { report: ReportRow; withPeople: boolean }) {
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
