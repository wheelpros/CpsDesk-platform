import { REPORT_FEEDBACK_MAX_LENGTH } from "@cpsdesk/contracts";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { DetailPanel } from "@/shared/ui/detail-panel";
import { Textarea } from "@/shared/ui/textarea";
import type { ReviewValues } from "./review-values";

/** A note to the author about the whole report. */
export function ReviewNote() {
  const { t } = useTranslation();
  const form = useFormContext<ReviewValues>();
  return (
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
  );
}
