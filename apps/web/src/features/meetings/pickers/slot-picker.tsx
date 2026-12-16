import type { OpenTimes } from "@cpsdesk/contracts";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { isolate } from "@/shared/lib/bidi";
import { cn } from "@/shared/lib/cn";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { DatePicker } from "@/shared/ui/date-picker";
import { Label } from "@/shared/ui/label";
import { browserZone } from "@/shared/lib/time/time-zones";
import { timeLabel } from "../meeting-time";

interface SlotPickerProps {
  day: string;
  onDay: (day: string) => void;
  min: string;
  max?: string;
  times: OpenTimes | undefined;
  loading: boolean;
  value: string | null;
  onChange: (startsAt: string) => void;
  invalid?: boolean;
}

/** A day, then that day's open times as buttons, in this browser's zone. */
export function SlotPicker({
  day,
  onDay,
  min,
  max,
  times,
  loading,
  value,
  onChange,
  invalid,
}: SlotPickerProps) {
  const { t, i18n } = useTranslation();
  const locale = dateLocaleOf(i18n.language);
  const dayId = useId();
  const groupId = useId();
  const slots = times?.slots ?? [];
  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor={dayId}>{t("meetings.requestForm.day")}</Label>
        <DatePicker
          id={dayId}
          value={day}
          onChange={onDay}
          placeholder={t("meetings.form.choose")}
          min={min}
          max={max}
        />
      </div>
      <div className="grid gap-1.5">
        <span id={groupId} className="text-[13px] font-bold">
          {t("meetings.requestForm.times")}
        </span>
        {loading && slots.length === 0 ? (
          <p className="text-[13px] text-ink-muted" aria-live="polite">
            {t("meetings.requestForm.loading")}
          </p>
        ) : slots.length === 0 ? (
          <p className="text-[13px] text-ink-muted" aria-live="polite">
            {t("meetings.requestForm.noTimes")}
          </p>
        ) : (
          <div
            role="radiogroup"
            aria-labelledby={groupId}
            aria-invalid={invalid || undefined}
            className="grid grid-cols-3 gap-2 tablet:grid-cols-4"
          >
            {slots.map(({ startsAt }) => {
              const chosen = value === startsAt;
              return (
                <button
                  key={startsAt}
                  type="button"
                  role="radio"
                  aria-checked={chosen}
                  onClick={() => onChange(startsAt)}
                  className={cn(
                    "h-10 rounded-lg border border-field-line text-[13px] font-bold tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-brand/30",
                    chosen ? "border-brand bg-brand text-brand-ink" : "bg-surface hover:bg-canvas",
                  )}
                >
                  {timeLabel(startsAt, locale)}
                </button>
              );
            })}
          </div>
        )}
        <p className="text-xs text-ink-muted">
          {t("meetings.timesIn", { zone: isolate(browserZone()) })}
        </p>
      </div>
    </div>
  );
}
