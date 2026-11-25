import { PHASE_PRIORITIES, type PhaseVisibility } from "@cpsdesk/contracts";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import { VisibilityBadge } from "@/features/projects/project-labels";
import { FormCard } from "../form-card";
import { GoesLiveHint } from "./goes-live-hint";
import type { PhaseFormValues } from "../phase-form-schema";

interface SchedulingCardProps {
  form: UseFormReturn<PhaseFormValues>;
  visibility: PhaseVisibility;
}

/**
 * When the client sees the phase, and how pressing it is. Publish
 * immediately comes first; while it is on there is no date or time to pick.
 */
export function SchedulingCard({ form, visibility }: SchedulingCardProps) {
  const { t } = useTranslation();
  const switchId = useId();
  const [date, publishNow] = form.watch(["date", "publishNow"]);
  return (
    <FormCard
      id="phase-scheduling"
      title={t("projects.phaseForm.scheduling")}
      aside={<VisibilityBadge visibility={visibility} />}
    >
      <Controller
        control={form.control}
        name="publishNow"
        render={({ field }) => (
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={switchId} className="text-[13px] font-bold">
              {t("projects.phaseForm.publishNow")}
            </label>
            <Switch id={switchId} checked={field.value} onCheckedChange={field.onChange} />
          </div>
        )}
      />
      {!publishNow && (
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
      )}
      <p
        className="rounded-control bg-canvas px-3 py-2.5 text-xs text-ink-muted"
        aria-live="polite"
      >
        {t(`projects.phaseForm.visibilityHint.${visibility}`)}
        {visibility === "scheduled" && date && <GoesLiveHint day={date} />}
      </p>
      <Controller
        control={form.control}
        name="dueDate"
        render={({ field }) => (
          <FormField label={t("projects.phaseForm.dueDate")}>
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
      <Controller
        control={form.control}
        name="priority"
        render={({ field }) => (
          <div className="grid gap-2">
            <span id="phase-priority-label" className="text-[13px]">
              {t("projects.phaseForm.priority")}
            </span>
            <div
              role="group"
              aria-labelledby="phase-priority-label"
              className="grid grid-cols-3 gap-0.5 rounded-control bg-tab-track p-1"
            >
              {PHASE_PRIORITIES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={field.value === value}
                  onClick={() => field.onChange(value)}
                  className={cn(
                    "h-8 rounded-lg text-[13px] font-bold text-tab-ink outline-none focus-visible:ring-3 focus-visible:ring-focus/30",
                    field.value === value && "bg-surface text-ink shadow-tab",
                  )}
                >
                  {t(`projects.priority.${value}`)}
                </button>
              ))}
            </div>
          </div>
        )}
      />
    </FormCard>
  );
}
