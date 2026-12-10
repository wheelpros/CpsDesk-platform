import type { ActivityWork, ReportActivity } from "@cpsdesk/contracts";
import { ArrowRight, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { ActivityLine } from "../../activities/activity-line";
import { OutcomeField, StatusField } from "../../activities/work-fields";
import { WorkBadge } from "../../common/report-badges";
import { reportsApi } from "../../reports-api";
import { Feedback } from "../read/feedback";
import { useAutosave } from "./saves/use-autosave";
import type { ReportSaves } from "./saves/use-report-saves";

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
  const { t } = useTranslation();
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
      tools={open && activity.canRemove && <RemoveActivity {...props} />}
    >
      {activity.details && (
        <p className="text-[13px] whitespace-pre-line text-ink-muted">
          <bdi>{activity.details}</bdi>
        </p>
      )}
      {activity.verdict === "changes" && <Feedback text={activity.feedback} />}
      <div className="tablet:w-60">
        <StatusField value={status} onChange={(next) => work.choose({ status: next })} />
      </div>
      <OutcomeField
        value={outcome}
        onChange={(next) => work.change({ outcome: next })}
        onBlur={work.commit}
      />
      {onNext && (
        <Button type="button" variant="secondary" onClick={onNext} className="justify-self-end">
          {t("reports.details.next")}
          <ArrowRight aria-hidden className="rtl:-scale-x-100" />
        </Button>
      )}
    </ActivityLine>
  );
}

function RemoveActivity({ reportId, activity, number, saves }: WorkActivityProps) {
  const { t } = useTranslation();
  const label = t("reports.activity.remove", { number });
  const remove = () => {
    // What was typed in it goes with it.
    saves.stopTyping(activity.id);
    saves.save({
      part: activity.id,
      run: () => reportsApi.removeActivity(reportId, activity.id),
      onSaved: () => toast.warning(t("reports.activity.removed")),
    });
  };
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={remove}
    >
      <Trash2 aria-hidden className="text-danger" />
    </Button>
  );
}
