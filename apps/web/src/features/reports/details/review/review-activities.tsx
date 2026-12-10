import { REPORT_FEEDBACK_MAX_LENGTH, type ReportActivity } from "@cpsdesk/contracts";
import { ArrowRight } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useOpenItem } from "@/shared/hooks/use-open-item";
import { Button } from "@/shared/ui/button";
import { DetailPanel } from "@/shared/ui/detail-panel";
import { Textarea } from "@/shared/ui/textarea";
import { ActivityLine } from "../../activities/activity-line";
import { WorkBadge } from "../../common/report-badges";
import { Feedback } from "../read/feedback";
import { ActivityText } from "../read/read-activity";
import type { ReviewValues } from "./review-values";
import { VerdictFields } from "./verdict-fields";

/** Every activity with a verdict under it, then a note to the author. */
export function ReviewActivities({ activities }: { activities: readonly ReportActivity[] }) {
  const { t } = useTranslation();
  const form = useFormContext<ReviewValues>();
  const { errors } = form.formState;
  const opened = useOpenItem(errors.verdicts);
  const verdicts = form.watch("verdicts");
  return (
    <div className="grid gap-4">
      <DetailPanel id="report-activities" title={t("reports.details.tabs.activities")}>
        <ol className="grid gap-3">
          {activities.map((activity, index) => {
            const needsChanges = verdicts[index]?.result === "changes";
            return (
              <ActivityLine
                key={activity.id}
                number={index + 1}
                title={<bdi>{activity.title}</bdi>}
                summary={needsChanges ? verdicts[index]?.feedback : activity.outcome}
                problem={
                  errors.verdicts?.[index] ? t("reports.review.feedbackRequired") : undefined
                }
                badge={<WorkBadge status={activity.status} />}
                done={!needsChanges && activity.status === "done"}
                open={opened.open === index}
                onToggle={() => opened.toggle(index)}
              >
                <ActivityText activity={activity} />
                {activity.verdict === "changes" && <Feedback text={activity.feedback} />}
                <VerdictFields index={index} />
                {index < activities.length - 1 && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => opened.show(index + 1)}
                    className="justify-self-end"
                  >
                    {t("reports.details.next")}
                    <ArrowRight aria-hidden className="rtl:-scale-x-100" />
                  </Button>
                )}
              </ActivityLine>
            );
          })}
        </ol>
      </DetailPanel>
      <DetailPanel id="review-note" title={t("reports.review.note")}>
        <Textarea
          dir="auto"
          rows={3}
          maxLength={REPORT_FEEDBACK_MAX_LENGTH}
          aria-labelledby="review-note"
          placeholder={t("reports.form.optional")}
          {...form.register("note")}
        />
      </DetailPanel>
    </div>
  );
}
