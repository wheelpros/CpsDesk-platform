import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import type { Weekday } from "./availability-draft";

export function DayHours({
  day,
  ranges,
  onChange,
}: {
  day: Weekday;
  ranges: [string, string][];
  onChange: (ranges: [string, string][]) => void;
}) {
  const { t } = useTranslation();
  const name = t(`meetings.weekdays.${day}`);
  const update = (index: number, edge: 0 | 1, value: string) =>
    onChange(
      ranges.map((range, i) =>
        i === index ? (edge === 0 ? [value, range[1]] : [range[0], value]) : range,
      ),
    );
  const lastEnd = ranges.at(-1)?.[1];
  const next: [string, string] =
    lastEnd && lastEnd < "22:00" ? [lastEnd, "23:00"] : ["09:00", "17:00"];
  return (
    <div className="grid gap-2 rounded-xl border border-line px-3 py-2.5 tablet:grid-cols-[7rem_1fr_auto] tablet:items-center">
      <span className="text-[13px] font-bold">{name}</span>
      <div className="grid gap-2">
        {ranges.length === 0 && (
          <span className="text-[13px] text-ink-muted">
            {t("meetings.availabilityForm.closed")}
          </span>
        )}
        {ranges.map(([from, to], index) => (
          <div key={index} className="flex items-center gap-2">
            <Input
              type="time"
              dir="ltr"
              step={900}
              aria-label={`${name} · ${t("meetings.availabilityForm.from")}`}
              value={from}
              onChange={(event) => update(index, 0, event.target.value)}
              className="w-32"
            />
            <span aria-hidden className="text-ink-muted">
              –
            </span>
            <Input
              type="time"
              dir="ltr"
              step={900}
              aria-label={`${name} · ${t("meetings.availabilityForm.to")}`}
              value={to}
              onChange={(event) => update(index, 1, event.target.value)}
              className="w-32"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("meetings.availabilityForm.removeRange", { day: name })}
              onClick={() => onChange(ranges.filter((_, i) => i !== index))}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        ))}
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={ranges.length >= 4}
        onClick={() => onChange([...ranges, next])}
        aria-label={t("meetings.availabilityForm.addRange", { day: name })}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  );
}
