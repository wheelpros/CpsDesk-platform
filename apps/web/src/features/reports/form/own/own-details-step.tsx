import { Controller, useFormContext } from "react-hook-form";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import type { Choice } from "../../people/choices";
import { ReviewersField } from "../../people/reviewers-field";
import { ReportStepHeading } from "../common/report-step-heading";
import { TitleField } from "../common/title-field";
import type { OwnReportValues } from "./own-report-values";

/** What the report is called and who reviews it. */
export function OwnDetailsStep({ reviewers }: { reviewers: readonly Choice[] }) {
  const form = useFormContext<OwnReportValues>();
  const errorOf = useErrorOf(form);
  return (
    <div className="grid gap-5">
      <ReportStepHeading form="own" step="details" />
      <FormCard>
        <TitleField />
      </FormCard>
      <FormCard>
        <Controller
          control={form.control}
          name="reviewerIds"
          render={({ field }) => (
            <ReviewersField
              choices={reviewers}
              value={field.value}
              onChange={(ids) => {
                field.onChange(ids);
                form.clearErrors("reviewerIds");
              }}
              error={errorOf("reviewerIds")}
            />
          )}
        />
      </FormCard>
    </div>
  );
}
