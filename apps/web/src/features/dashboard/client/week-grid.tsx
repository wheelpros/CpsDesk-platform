import { useTranslation } from "react-i18next";
import { byDay, today } from "@/features/projects/calendar/calendar-grid";
import {
  EntryChip,
  fullDate,
  weekdayName,
  type CalendarEntry,
} from "@/features/projects/calendar/month-calendar";
import { cn } from "@/shared/lib/cn";
import { dateLocaleOf } from "@/shared/lib/dates";

interface WeekGridProps {
  /** The days to draw: seven for the week, one for the day. */
  days: readonly string[];
  entries: readonly CalendarEntry[];
  selected: string;
  onSelect: (day: string) => void;
  label: string;
}

/**
 * Days side by side, each listing its updates with their times. On a phone
 * the days stack into rows.
 */
export function WeekGrid({ days, entries, selected, onSelect, label }: WeekGridProps) {
  const { t, i18n } = useTranslation();
  const locale = dateLocaleOf(i18n.language);
  const ofDay = byDay(entries);
  const now = today();
  return (
    <ul
      aria-label={label}
      className={cn(
        "grid overflow-hidden rounded-control border border-line",
        days.length > 1 && "tablet:grid-cols-7",
      )}
    >
      {days.map((date) => {
        const items = ofDay.get(date) ?? [];
        const summary = items.length
          ? t("dashboard.calendar.updatesOn", { count: items.length })
          : t("dashboard.calendar.noUpdates");
        const isSelected = date === selected;
        return (
          <li
            key={date}
            className="border-line not-first:border-t tablet:not-first:border-t-0 tablet:not-first:border-s"
          >
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(date)}
              className={cn(
                "grid h-full w-full content-start gap-1.5 p-2 text-start outline-none focus-visible:ring-3 focus-visible:ring-brand/30 focus-visible:ring-inset",
                days.length > 1 ? "min-h-16 tablet:min-h-40" : "min-h-32",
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
