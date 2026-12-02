import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import type { PostFormValues } from "../../model/post-form-schema";
import { SwitchRow } from "../../parts/switch-row";

/** Publish now, or pick the day and time the client sees the post. */
export function ScheduleFields({ form }: { form: UseFormReturn<PostFormValues> }) {
  const { t } = useTranslation();
  const today = useAgencyToday();
  const [date, publishNow] = form.watch(["date", "publishNow"]);
  const timeError = form.formState.errors.time?.message;
  return (
    <>
      <Controller
        control={form.control}
        name="publishNow"
        render={({ field }) => (
          <SwitchRow
            label={t("content.form.publishNow")}
            hint={t("content.form.publishNowHint")}
            checked={field.value}
            onChange={field.onChange}
          />
        )}
      />
      {!publishNow && (
        <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
          <Controller
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormField label={t("content.form.date")}>
                {({ id }) => (
                  <DatePicker
                    id={id}
                    value={field.value}
                    onChange={field.onChange}
                    min={today}
                    placeholder={t("projects.form.pickDate")}
                    clearLabel={t("projects.form.clearDate")}
                  />
                )}
              </FormField>
            )}
          />
          <FormField label={t("content.form.time")} error={timeError && t(timeError)}>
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
      )}
    </>
  );
}
