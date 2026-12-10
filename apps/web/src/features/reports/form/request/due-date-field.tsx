import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import type { RequestValues } from "./request-values";

export function DueDateField({ today }: { today: string }) {
  const { t } = useTranslation();
  const form = useFormContext<RequestValues>();
  const errorOf = useErrorOf(form);
  return (
    <FormField label={t("reports.form.dueDate")} error={errorOf("dueDate")}>
      {({ id, describedBy, isInvalid }) => (
        <Controller
          control={form.control}
          name="dueDate"
          render={({ field }) => (
            <DatePicker
              id={id}
              value={field.value}
              onChange={(day) => {
                field.onChange(day);
                form.clearErrors("dueDate");
              }}
              placeholder={t("reports.form.notSet")}
              min={today}
              invalid={isInvalid}
              describedBy={describedBy}
            />
          )}
        />
      )}
    </FormField>
  );
}
