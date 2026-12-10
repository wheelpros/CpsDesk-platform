import type { ReportRow } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { ClipboardCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { PersonAvatar, usePersonName } from "../../common/person-name";
import { ReportBadges } from "../../common/report-badges";
import { ReportSource } from "../../common/report-source";
import { ReportRowMenu } from "./report-row-menu";
import type { ReportRowsProps } from "./report-rows";

export function PhoneReports({ groups, withPeople = false }: ReportRowsProps) {
  return groups.map((group) => (
    <section key={group.id} aria-labelledby={group.title && `reports-${group.id}`}>
      {group.title && (
        <h3 id={`reports-${group.id}`} className="bg-canvas px-4 py-2.5 text-[13px] font-bold">
          {group.title}
        </h3>
      )}
      <ul className="divide-y divide-line">
        {group.reports.map((report) => (
          <PhoneReport key={report.id} report={report} withPeople={withPeople} />
        ))}
      </ul>
    </section>
  ));
}

function PhoneReport({ report, withPeople }: { report: ReportRow; withPeople: boolean }) {
  const nameOf = usePersonName();
  return (
    <li className="relative flex items-start gap-3 px-4 py-3.5">
      {withPeople ? (
        <PersonAvatar person={report.author} />
      ) : (
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft"
        >
          <ClipboardCheck className="size-4" />
        </span>
      )}
      <span className="grid min-w-0 flex-1 gap-1">
        <Link
          to="/activity-reports/$id"
          params={{ id: report.id }}
          className="font-bold after:absolute after:inset-0"
        >
          <bdi>{report.title}</bdi>
        </Link>
        <span className="text-xs text-ink-muted">
          {withPeople ? <bdi>{nameOf(report.author)}</bdi> : <ReportSource report={report} />}
          {" · "}
          <Standing report={report} />
        </span>
        <ReportBadges report={report} withHelp={withPeople} />
      </span>
      <span className="relative">
        <ReportRowMenu report={report} />
      </span>
    </li>
  );
}

/** The due day, or how much is done on a report without one. */
function Standing({ report }: { report: ReportRow }) {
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
