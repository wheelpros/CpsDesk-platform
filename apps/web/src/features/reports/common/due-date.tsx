import type { ReportRow } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";

/** The due day, marked once it has passed and the report isn't sent. Own reports have none. */
export function DueDate({ report }: { report: Pick<ReportRow, "dueDate" | "overdue"> }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  if (!report.dueDate) return <span className="text-ink-muted">{t("reports.noDue")}</span>;
  const date = <span className="tabular-nums">{formatDate(report.dueDate)}</span>;
  if (!report.overdue) return date;
  return (
    <span className="grid font-bold text-danger">
      {date}
      <span className="text-xs">{t("reports.overdue")}</span>
    </span>
  );
}
