import type { ActivityReport } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { DetailPanel } from "@/shared/ui/detail-panel";
import { ReportLayout } from "../page/report-layout";
import { ReadActivity } from "./read-activity";
import { ReadDay } from "./read-day";

/** A report the viewer can only read: reviewed, with its reviewers, or still being filled in. */
export function ReadReport({ report }: { report: ActivityReport }) {
  const { t } = useTranslation();
  return (
    <ReportLayout
      report={report}
      activities={
        <DetailPanel id="report-activities" title={t("reports.details.tabs.activities")}>
          {report.activities.length ? (
            <ol className="grid gap-3">
              {report.activities.map((activity, index) => (
                <ReadActivity key={activity.id} activity={activity} number={index + 1} />
              ))}
            </ol>
          ) : (
            <p className="text-[13px] text-ink-muted">{t("reports.details.noActivities")}</p>
          )}
        </DetailPanel>
      }
      endOfDay={<ReadDay report={report} />}
    />
  );
}
