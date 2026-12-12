import type { ActivityWork, ReportActivity } from "@cpsdesk/contracts";
import { ActivityDetails } from "../../../activities/activity-details";
import { ActivityLine } from "../../../activities/activity-line";
import { NextActivity } from "../../../activities/next-activity";
import { OutcomeField } from "../../../activities/outcome-field";
import { StatusField } from "../../../activities/status-field";
import { WorkBadge } from "../../../common/badges/work-badge";
import { reportsApi } from "../../../reports-api";
import { Feedback } from "../../read/feedback";
import { useAutosave } from "../saves/use-autosave";
import type { ReportSaves } from "../saves/use-report-saves";
import { RemoveActivity } from "./remove-activity";

interface WorkActivityProps {
  reportId: string;
  activity: ReportActivity;
  number: number;
  saves: ReportSaves;
  open: boolean;
  onToggle: () => void;
  /** Opens the next activity; none on the last. */
  onNext?: () => void;
}

/** An activity its author works on: the status saves as it is chosen, the outcome on leaving it. */
export function WorkActivity(props: WorkActivityProps) {
  const { reportId, activity, number, saves, open, onToggle, onNext } = props;
  const work = useAutosave({
    saves,
    part: activity.id,
    saved: { status: activity.status, outcome: activity.outcome ?? "" },
    send: (value: ActivityWork & { outcome: string }) =>
      reportsApi.saveWork(reportId, activity.id, value),
  });
  const { status, outcome } = work.value;
  return (
    <ActivityLine
      number={number}
      title={<bdi>{activity.title}</bdi>}
      summary={outcome || activity.details}
      badge={<WorkBadge status={status} />}
      done={status === "done"}
      open={open}
      onToggle={onToggle}
      tools={
        open &&
        activity.canRemove && (
          <RemoveActivity reportId={reportId} activity={activity} number={number} saves={saves} />
        )
      }
    >
      <ActivityDetails details={activity.details} />
      {activity.verdict === "changes" && <Feedback text={activity.feedback} />}
      <div className="tablet:w-60">
        <StatusField value={status} onChange={(next) => work.choose({ status: next })} />
      </div>
      <OutcomeField
        value={outcome}
        onChange={(next) => work.change({ outcome: next })}
        onBlur={work.commit}
      />
      {onNext && <NextActivity onNext={onNext} />}
    </ActivityLine>
  );
}
