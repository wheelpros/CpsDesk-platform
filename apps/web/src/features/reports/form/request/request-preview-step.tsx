import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { formatList } from "@/shared/lib/lists";
import { useFormatDate } from "@/shared/lib/time/dates";
import { DetailFact } from "@/shared/ui/detail-panel";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { ActivityNumber } from "../../activities/activity-number";
import { ReportStepHeading } from "../common/report-step-heading";
import type { RequestValues } from "./request-values";

/** The request as it goes out. `people` are the names of who gets it. */
export function RequestPreviewStep({ people }: { people: readonly string[] }) {
  const { t, i18n } = useTranslation();
  const formatDate = useFormatDate();
  const { title, dueDate, activities } = useFormContext<RequestValues>().getValues();
  return (
    <div className="grid gap-5">
      <ReportStepHeading form="request" step="preview" />
      <FormCard>
        <dl className="grid gap-4 tablet:grid-cols-3">
          <DetailFact label={t("reports.form.title")}>
            <bdi>{title}</bdi>
          </DetailFact>
          <DetailFact label={t("reports.form.people")}>
            {formatList(people.map(isolate), i18n.language)}
          </DetailFact>
          <DetailFact label={t("reports.form.dueDate")}>{formatDate(dueDate)}</DetailFact>
        </dl>
        <ol className="grid gap-3 border-t border-line pt-4.5">
          {activities.map((activity, index) => (
            <li key={index} className="flex items-start gap-3">
              <ActivityNumber number={index + 1} />
              <span className="grid min-w-0 gap-0.5 pt-0.5">
                <bdi className="text-sm font-bold">{activity.title}</bdi>
                {activity.details && (
                  <span className="text-[13px] whitespace-pre-line text-ink-muted">
                    <bdi>{activity.details}</bdi>
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
      </FormCard>
    </div>
  );
}
