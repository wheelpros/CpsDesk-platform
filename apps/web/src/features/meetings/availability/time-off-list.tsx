import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { today } from "@/shared/calendar/calendar-grid";
import { Button } from "@/shared/ui/button";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import type { AvailabilityDraft } from "./availability-draft";

export function TimeOffList({
  value,
  onChange,
}: {
  value: AvailabilityDraft["timeOff"];
  onChange: (value: AvailabilityDraft["timeOff"]) => void;
}) {
  const { t } = useTranslation();
  const update = (index: number, patch: Partial<AvailabilityDraft["timeOff"][number]>) =>
    onChange(value.map((off, i) => (i === index ? { ...off, ...patch } : off)));
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1.5 text-[13px] font-bold">
        {t("meetings.availabilityForm.timeOff")}
      </legend>
      {value.length === 0 && (
        <p className="text-[13px] text-ink-muted">{t("meetings.availabilityForm.noTimeOff")}</p>
      )}
      {value.map((off, index) => (
        <div
          key={index}
          className="grid items-end gap-2 rounded-xl border border-line p-3 tablet:grid-cols-[1fr_1fr_1fr_auto]"
        >
          <FormField label={t("meetings.availabilityForm.firstDay")}>
            {({ id }) => (
              <DatePicker
                id={id}
                value={off.dateFrom}
                onChange={(dateFrom) =>
                  update(index, { dateFrom, dateTo: off.dateTo < dateFrom ? dateFrom : off.dateTo })
                }
                placeholder={t("meetings.form.choose")}
              />
            )}
          </FormField>
          <FormField label={t("meetings.availabilityForm.lastDay")}>
            {({ id }) => (
              <DatePicker
                id={id}
                value={off.dateTo}
                min={off.dateFrom}
                onChange={(dateTo) => update(index, { dateTo })}
                placeholder={t("meetings.form.choose")}
              />
            )}
          </FormField>
          <FormField label={t("meetings.availabilityForm.label")}>
            {({ id }) => (
              <Input
                id={id}
                dir="auto"
                maxLength={120}
                value={off.label ?? ""}
                onChange={(event) => update(index, { label: event.target.value })}
              />
            )}
          </FormField>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("meetings.availabilityForm.removeTimeOff")}
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="justify-self-start"
        disabled={value.length >= 50}
        onClick={() => onChange([...value, { dateFrom: today(), dateTo: today(), label: null }])}
      >
        <Plus aria-hidden />
        {t("meetings.availabilityForm.addTimeOff")}
      </Button>
    </fieldset>
  );
}
