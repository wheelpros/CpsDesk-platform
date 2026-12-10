import type { ReportActivity } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ActivityDetails } from "../../activities/activity-details";

/** What was to be done, and what came of it. */
export function ActivityText({ activity }: { activity: ReportActivity }) {
  const { t } = useTranslation();
  return (
    <>
      <ActivityDetails details={activity.details} />
      {activity.outcome ? (
        <p className="text-[13px] whitespace-pre-line">
          <bdi>{activity.outcome}</bdi>
        </p>
      ) : (
        <p className="text-[13px] text-ink-muted">{t("reports.details.noOutcome")}</p>
      )}
    </>
  );
}
