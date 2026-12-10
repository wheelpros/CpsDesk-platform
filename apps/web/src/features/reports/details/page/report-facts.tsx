import type { ActivityReport } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import { FactTile } from "@/shared/ui/fact-tile";
import { ReportBadges } from "../../common/badges/report-badges";
import { DueDate } from "../../common/due-date";
import { usePersonName } from "../../people/use-person-name";

export function ReportFacts({ report }: { report: ActivityReport }) {
  const { t, i18n } = useTranslation();
  const nameOf = usePersonName();
  const reviewers = report.reviewers.map((person) => isolate(nameOf(person)));
  return (
    <dl className="grid grid-cols-2 gap-3 tablet:grid-cols-4">
      <FactTile label={t("reports.details.facts.status")}>
        <ReportBadges report={report} withHelp />
      </FactTile>
      <FactTile label={t("reports.details.facts.due")}>
        <DueDate report={report} />
      </FactTile>
      <FactTile label={t("reports.details.facts.done")}>
        <span className="tabular-nums">{t("reports.progress", report.progress)}</span>
      </FactTile>
      <FactTile label={t("reports.details.facts.reviewers")}>
        {reviewers.length ? formatList(reviewers, i18n.language) : t("reports.details.noReviewer")}
      </FactTile>
    </dl>
  );
}
