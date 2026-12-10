import type { ReportActivity } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { ActivityNumber } from "../../activities/activity-line";
import { WorkBadge } from "../../common/report-badges";
import { Feedback } from "./feedback";

interface ReadActivityProps {
  activity: ReportActivity;
  number: number;
}

/** An activity nobody can change now, with its outcome in full. */
export function ReadActivity({ activity, number }: ReadActivityProps) {
  return (
    <li className="flex items-start gap-3 rounded-control border border-line bg-canvas p-3.5">
      <ActivityNumber number={number} done={activity.status === "done"} />
      <div className="grid min-w-0 flex-1 gap-2 pt-0.5">
        <bdi className="text-sm font-bold">{activity.title}</bdi>
        <ActivityText activity={activity} />
        {activity.verdict === "changes" && <Feedback text={activity.feedback} />}
      </div>
      <WorkBadge status={activity.status} />
    </li>
  );
}

/** What was to be done, and what came of it. */
export function ActivityText({ activity }: { activity: ReportActivity }) {
  const { t } = useTranslation();
  return (
    <>
      {activity.details && (
        <p className="text-[13px] whitespace-pre-line text-ink-muted">
          <bdi>{activity.details}</bdi>
        </p>
      )}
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
