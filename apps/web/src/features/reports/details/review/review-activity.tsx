import type { ReportActivity } from "@cpsdesk/contracts";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ActivityLine } from "../../activities/activity-line";
import { NextActivity } from "../../activities/next-activity";
import { WorkBadge } from "../../common/badges/work-badge";
import { ActivityText } from "../read/activity-text";
import { Feedback } from "../read/feedback";
import type { ReviewValues } from "./review-values";
import { VerdictFields } from "./verdict-fields";

interface ReviewActivityProps {
  activity: ReportActivity;
  index: number;
  open: boolean;
  onToggle: () => void;
  /** Opens the next activity; none on the last. */
  onNext?: () => void;
}

/** What was done on an activity, with the reviewer's verdict under it. */
export function ReviewActivity({ activity, index, open, onToggle, onNext }: ReviewActivityProps) {
  const { t } = useTranslation();
  const form = useFormContext<ReviewValues>();
  const { result, feedback } = form.watch(`verdicts.${index}`);
  const needsChanges = result === "changes";
  return (
    <ActivityLine
      number={index + 1}
      title={<bdi>{activity.title}</bdi>}
      summary={needsChanges ? feedback : activity.outcome}
      problem={
        form.formState.errors.verdicts?.[index] ? t("reports.review.feedbackRequired") : undefined
      }
      badge={<WorkBadge status={activity.status} />}
      done={!needsChanges && activity.status === "done"}
      open={open}
      onToggle={onToggle}
    >
      <ActivityText activity={activity} />
      {activity.verdict === "changes" && <Feedback text={activity.feedback} />}
      <VerdictFields index={index} />
      {onNext && <NextActivity onNext={onNext} />}
    </ActivityLine>
  );
}
