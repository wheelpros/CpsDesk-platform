import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import type { ReportRowsProps } from "./report-rows";
import { ReportTableRow } from "./report-table-row";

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
