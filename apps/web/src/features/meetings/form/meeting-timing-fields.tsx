import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { today } from "@/shared/calendar/calendar-grid";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { DurationSelect } from "../pickers/duration-select";
import type { MeetingFormValues } from "./meeting-form-schema";
import { browserZone } from "@/shared/lib/time/time-zones";

import { useFormError } from "./use-form-error";

/** The day, time and length, in the zone this browser is in. */
export function MeetingTimingFields({ values }: { values: UseFormReturn<MeetingFormValues> }) {
  const { t } = useTranslation();
  const errorOf = useFormError(values);
  return (
    <>
      <div className="grid gap-4 tablet:grid-cols-3">
        <Controller
          control={values.control}
          name="date"
          render={({ field }) => (
            <FormField label={t("meetings.date")} error={errorOf("date")}>
              {({ id, describedBy, isInvalid }) => (
                <DatePicker
                  id={id}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={t("meetings.form.choose")}
                  min={today()}
                  invalid={isInvalid}
                  describedBy={describedBy}
                />
              )}
            </FormField>
          )}
        />
        <FormField label={t("meetings.time")} error={errorOf("time")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              type="time"
              dir="ltr"
              step={300}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...values.register("time")}
            />
          )}
        </FormField>
        <Controller
          control={values.control}
          name="duration"
          render={({ field }) => (
            <FormField label={t("meetings.duration")}>
              {({ id }) => <DurationSelect id={id} value={field.value} onChange={field.onChange} />}
            </FormField>
          )}
        />
      </div>
      <p className="-mt-2 text-xs text-ink-muted">
        {t("meetings.timesIn", { zone: isolate(browserZone()) })}
      </p>
    </>
  );
}
