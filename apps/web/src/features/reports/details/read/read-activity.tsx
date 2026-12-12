import type { ReportActivity } from "@cpsdesk/contracts";
import { ActivityNumber } from "../../activities/activity-number";
import { WorkBadge } from "../../common/badges/work-badge";
import { ActivityText } from "./activity-text";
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
