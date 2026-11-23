import type { PhaseVisibility } from "@cpsdesk/contracts";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import type { PhaseFormValues } from "./phase-form-schema";

interface SchedulingCardProps {
  form: UseFormReturn<PhaseFormValues>;
  visibility: PhaseVisibility;
}

/** When the client sees the phase: now, from a date, or not yet. */
export function SchedulingCard({ form, visibility }: SchedulingCardProps) {
  const { t } = useTranslation();
  const switchId = useId();
  const date = form.watch("date");
  return (
    <Card aria-labelledby="phase-scheduling">
      <h2
        id="phase-scheduling"
        className="border-b border-line px-4 py-4.5 text-[17px] font-bold tablet:px-6"
      >
        {t("projects.phaseForm.scheduling")}
      </h2>
      <div className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <div className="grid grid-cols-2 gap-3">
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
        <Controller
          control={form.control}
          name="publishNow"
          render={({ field }) => (
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={switchId} className="text-[13px]">
                {t("projects.phaseForm.publishNow")}
              </label>
              <Switch id={switchId} checked={field.value} onCheckedChange={field.onChange} />
            </div>
          )}
        />
        <p className="text-xs text-ink-muted" aria-live="polite">
          {t(`projects.phaseForm.visibilityHint.${visibility}`)}
        </p>
      </div>
    </Card>
  );
}
