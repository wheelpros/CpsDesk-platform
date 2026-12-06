import { useTranslation } from "react-i18next";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { byDay, monthGrid, today, weekdayOrder, weekStartFor } from "../calendar-grid";
import type { CalendarEntry } from "../calendar-entry";
import { monthTitle, fullDate, weekdayName } from "../date-names";
import type { EntryTone } from "../entry-tone";
import { DayCell } from "./day-cell";

export interface MonthGridProps {
  month: string;
  entries: readonly CalendarEntry[];
  /** The project's span, tinted, with its first and last day marked. */
  range?: { start: string; end: string };
  selected: string | null;
  onSelect: (day: string | null) => void;
  /** How a day's entries are counted for screen readers; phases by default. */
  countLabel?: (count: number) => string;
  tone?: EntryTone;
}

/** The month's weeks and their entries, without the title and the buttons around them. */
export function MonthGrid({
  month,
  entries,
  range,
  selected,
  onSelect,
  countLabel,
  tone = "status",
}: MonthGridProps) {
  const { t, i18n } = useTranslation();
  const isPhone = useIsPhone();
  const locale = dateLocaleOf(i18n.language);
  const weekStart = weekStartFor(i18n.language);
  const weeks = monthGrid(month, weekStart);
  const days = byDay(entries);
  const now = today();
  const summaryOf = (count: number) =>
    count
      ? (countLabel?.(count) ?? t("projects.calendar.phasesOn", { count }))
      : t("projects.calendar.noPhases");
  const markOf = (date: string) =>
    date === range?.start
      ? t("projects.calendar.start")
      : date === range?.end
        ? t("projects.calendar.end")
        : null;

  return (
    <div
      role="grid"
      aria-label={monthTitle(month, locale)}
      className="grid overflow-hidden rounded-control border border-line"
    >
      <div role="row" className="grid grid-cols-7 bg-canvas">
        {weekdayOrder(weekStart).map((weekday) => (
          <span
            key={weekday}
            role="columnheader"
            className="px-1 py-2 text-center text-[11px] font-bold text-ink-muted"
          >
            {weekdayName(locale, weekday, isPhone)}
          </span>
        ))}
      </div>
      {weeks.map((week) => (
        <div role="row" key={week[0]!.date} className="grid grid-cols-7">
          {week.map((day) => {
            const ofDay = days.get(day.date) ?? [];
            return (
              <DayCell
                key={day.date}
                day={day}
                entries={ofDay}
                isToday={day.date === now}
                isSelected={day.date === selected}
                inRange={Boolean(range && day.date >= range.start && day.date <= range.end)}
                mark={markOf(day.date)}
                compact={isPhone}
                tone={tone}
                label={`${fullDate(day.date, locale)}. ${summaryOf(ofDay.length)}`}
                onToggle={() => onSelect(day.date === selected ? null : day.date)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
