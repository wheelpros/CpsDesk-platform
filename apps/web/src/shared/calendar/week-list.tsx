import { useTranslation } from "react-i18next";
import { byDay, today } from "./calendar-grid";
import { EntryChip } from "./entry-chip";
import { fullDate, weekdayName } from "./date-names";
import type { CalendarEntry } from "./calendar-entry";
import { cn } from "@/shared/lib/cn";
import { dateLocaleOf } from "@/shared/lib/time/dates";

interface WeekListProps {
  days: readonly string[];
  entries: readonly CalendarEntry[];
  selected: string;
  onSelect: (day: string) => void;
  label: string;
}

/**
 * A week on a phone, which has no room for seven days of hours: a row per day,
 * listing its entries with their times.
 */
export function WeekList({ days, entries, selected, onSelect, label }: WeekListProps) {
  const { t, i18n } = useTranslation();
  const locale = dateLocaleOf(i18n.language);
  const ofDay = byDay(entries);
  const now = today();
  return (
    <ul aria-label={label} className="grid overflow-hidden rounded-control border border-line">
      {days.map((date) => {
        const items = ofDay.get(date) ?? [];
        const summary = items.length
          ? t("meetings.calendar.on", { count: items.length })
          : t("meetings.calendar.none");
        const isSelected = date === selected;
        return (
          <li key={date} className="border-line not-first:border-t">
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(date)}
              className={cn(
                "grid h-full min-h-16 w-full content-start gap-1.5 p-2 text-start outline-none focus-visible:ring-3 focus-visible:ring-brand/30 focus-visible:ring-inset",
                isSelected && "bg-brand-soft ring-2 ring-brand ring-inset",
              )}
            >
              <span className="sr-only">{`${fullDate(date, locale)}. ${summary}`}</span>
              <span
                aria-hidden
                className={cn(
                  "flex items-center gap-1.5 text-xs font-bold",
                  // The muted grey is too faint on the chosen day's tint.
                  isSelected ? "text-ink" : "text-ink-muted",
                )}
              >
                {weekdayName(locale, new Date(`${date}T00:00:00Z`).getUTCDay(), false)}
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-full text-ink tabular-nums",
                    date === now && "bg-brand text-brand-ink",
                  )}
                >
                  {Number(date.slice(8))}
                </span>
              </span>
              <span className="grid gap-1" aria-hidden>
                {items.map((entry) => (
                  <EntryChip key={entry.id} entry={entry} tone="brand" />
                ))}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
