import type { ReportActivity } from "@cpsdesk/contracts";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useOpenItem } from "@/shared/hooks/use-open-item";
import { DetailPanel } from "@/shared/ui/detail-panel";
import { ReviewActivity } from "./review-activity";
import type { ReviewValues } from "./review-values";

/** The activities to review, one open at a time. */
export function ReviewActivities({ activities }: { activities: readonly ReportActivity[] }) {
  const { t } = useTranslation();
  const { errors } = useFormContext<ReviewValues>().formState;
  const opened = useOpenItem(errors.verdicts);
  return (
    <DetailPanel id="report-activities" title={t("reports.details.tabs.activities")}>
      <ol className="grid gap-3">
        {activities.map((activity, index) => (
          <ReviewActivity
            key={activity.id}
            activity={activity}
            index={index}
            open={opened.open === index}
            onToggle={() => opened.toggle(index)}
            onNext={index < activities.length - 1 ? () => opened.show(index + 1) : undefined}
          />
        ))}
      </ol>
    </DetailPanel>
  );
}
