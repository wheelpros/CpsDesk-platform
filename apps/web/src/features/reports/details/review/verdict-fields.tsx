import { REPORT_FEEDBACK_MAX_LENGTH } from "@cpsdesk/contracts";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { FormField } from "@/shared/ui/form-field";
import { Segmented } from "@/shared/ui/segmented";
import { Textarea } from "@/shared/ui/textarea";
import type { ReviewValues } from "./review-values";

/** Approve, or say what should change. */
export function VerdictFields({ index }: { index: number }) {
  const { t } = useTranslation();
  const form = useFormContext<ReviewValues>();
  const errorOf = useErrorOf(form);
  const name = `verdicts.${index}` as const;
  const result = form.watch(`${name}.result`);
  return (
    <>
      <div className="max-w-sm">
        <Controller
          control={form.control}
          name={`${name}.result`}
          render={({ field }) => (
            <Segmented
              label={t("reports.review.verdictFor", { number: index + 1 })}
              hideLabel
              value={field.value}
              options={[
                { value: "approved", label: t("reports.review.approve") },
                { value: "changes", label: t("reports.review.needsChanges") },
              ]}
              onChange={(next) => {
                field.onChange(next);
                form.clearErrors(`${name}.feedback`);
              }}
            />
          )}
        />
      </div>
      {result === "changes" && (
        <FormField label={t("reports.review.feedback")} error={errorOf(`${name}.feedback`)}>
          {({ id, describedBy, isInvalid }) => (
            <Textarea
              id={id}
              dir="auto"
              rows={3}
              maxLength={REPORT_FEEDBACK_MAX_LENGTH}
              aria-required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register(`${name}.feedback`, {
                onChange: () => form.clearErrors(`${name}.feedback`),
              })}
            />
          )}
        </FormField>
      )}
    </>
  );
}
