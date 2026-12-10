import type { ReportRow } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { ClipboardCheck } from "lucide-react";
import { ReportBadges } from "../../common/badges/report-badges";
import { ReportSource } from "../../common/report-source";
import { PersonAvatar } from "../../people/person-avatar";
import { usePersonName } from "../../people/use-person-name";
import { ReportRowMenu } from "./report-row-menu";
import { Standing } from "./report-standing";

export function PhoneReport({ report, withPeople }: { report: ReportRow; withPeople: boolean }) {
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
