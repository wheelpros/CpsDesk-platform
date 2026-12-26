import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import type { Schedule } from "../model/schedule";

/** The day and time the client sees it; none publishes it as soon as it is saved. */
export function ScheduleFields() {
  const { t } = useTranslation();
  const today = useAgencyToday();
  const form = useFormContext<Schedule>();
  const errorOf = useErrorOf(form);
  const date = form.watch("date");
  return (
    <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
      <Controller
        control={form.control}
        name="date"
        render={({ field }) => (
          <FormField label={t("workForm.date")} error={errorOf("date")}>
            {({ id, describedBy, isInvalid }) => (
              <DatePicker
                id={id}
                value={field.value}
                onChange={(day) => {
                  form.clearErrors(["date", "time"]);
                  field.onChange(day);
                }}
                min={today}
                placeholder={t("projects.form.pickDate")}
                clearLabel={t("projects.form.clearDate")}
                invalid={isInvalid}
                describedBy={describedBy}
              />
            )}
          </FormField>
        )}
      />
      <FormField label={t("workForm.time")} error={errorOf("time")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            type="time"
            dir="ltr"
            disabled={!date}
            aria-required={Boolean(date)}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("time", { onChange: () => form.clearErrors("time") })}
          />
        )}
      </FormField>
    </div>
  );
}
