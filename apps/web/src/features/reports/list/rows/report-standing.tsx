import type { ReportRow } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";

/** The due day, or how much is done on a report without one. */
export function Standing({ report }: { report: ReportRow }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  if (!report.dueDate) return t("reports.progressDone", report.progress);
  const due = t("reports.dueOn", { date: formatDate(report.dueDate) });
  if (!report.overdue) return due;
  return (
    <span className="font-bold text-danger">
      {t("reports.overdue")} · {due}
    </span>
  );
}
