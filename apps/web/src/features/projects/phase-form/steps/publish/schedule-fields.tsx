import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import type { PhaseFormValues } from "../../model/phase-form-schema";

/** The day and time the client sees the phase; none publishes it as soon as it is saved. */
export function ScheduleFields({ form }: { form: UseFormReturn<PhaseFormValues> }) {
  const { t } = useTranslation();
  const date = form.watch("date");
  return (
    <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
      <Controller
        control={form.control}
        name="date"
        render={({ field }) => (
          <FormField label={t("projects.phaseForm.date")}>
            {({ id }) => (
              <DatePicker
                id={id}
                value={field.value}
                onChange={field.onChange}
                placeholder={t("projects.form.pickDate")}
                clearLabel={t("projects.form.clearDate")}
              />
            )}
          </FormField>
        )}
      />
      <FormField label={t("projects.phaseForm.time")}>
        {({ id }) => (
          <Input id={id} type="time" dir="ltr" disabled={!date} {...form.register("time")} />
        )}
      </FormField>
    </div>
  );
}
