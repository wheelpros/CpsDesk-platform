import { REPORT_DETAILS_MAX_LENGTH, REPORT_TITLE_MAX_LENGTH } from "@cpsdesk/contracts";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { cn } from "@/shared/lib/cn";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { OptionalTag } from "../../common/optional-tag";
import type { WithActivities } from "../activity-values";
import { OutcomeField } from "../outcome-field";
import { StatusField } from "../status-field";

interface ActivityFieldsProps {
  index: number;
  /** An own report is filled in as it is written; a plan holds only what to do. */
  withWork: boolean;
}

export function ActivityFields({ index, withWork }: ActivityFieldsProps) {
  const { t } = useTranslation();
  const form = useFormContext<WithActivities>();
  const errorOf = useErrorOf(form);
  const name = `activities.${index}` as const;
  return (
    <>
      <div className={cn("grid gap-4", withWork && "tablet:grid-cols-[minmax(0,1fr)_12rem]")}>
        <FormField label={t("reports.activity.title")} error={errorOf(`${name}.title`)}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              dir="auto"
              maxLength={REPORT_TITLE_MAX_LENGTH}
              aria-required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register(`${name}.title`, {
                onChange: () => form.clearErrors(`${name}.title`),
              })}
            />
          )}
        </FormField>
        {withWork && (
          <Controller
            control={form.control}
            name={`${name}.status`}
            render={({ field }) => <StatusField value={field.value} onChange={field.onChange} />}
          />
        )}
      </div>
      <FormField label={t("reports.activity.details")} aside={<OptionalTag />}>
        {({ id }) => (
          <Textarea
            id={id}
            dir="auto"
            rows={2}
            maxLength={REPORT_DETAILS_MAX_LENGTH}
            {...form.register(`${name}.details`)}
          />
        )}
      </FormField>
      {withWork && (
        <Controller
          control={form.control}
          name={`${name}.outcome`}
          render={({ field }) => (
            <OutcomeField value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
          )}
        />
      )}
    </>
  );
}
