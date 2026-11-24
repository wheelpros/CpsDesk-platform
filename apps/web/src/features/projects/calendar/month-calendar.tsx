import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { dateLocaleOf } from "@/shared/lib/dates";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import {
  byDay,
  monthGrid,
  shiftMonth,
  today,
  weekdayOrder,
  weekStartFor,
  type GridDay,
} from "./calendar-grid";

export interface CalendarEntry {
  id: string;
  title: string;
  date: string;
  done: boolean;
  /** Not visible to the client yet: drawn with a dashed edge. */
  pending?: boolean;
  /** Shown before the title, as 14:30. */
  time?: string | null;
  /** How long it lasts, when it has a length. */
  minutes?: number;
  /** A meeting keeps its own colours on any calendar: green once confirmed, amber and dashed while it waits. */
  kind?: "meeting";
}

/** Open and done phases in amber and green, or every entry in the agency's colour. */
export type EntryTone = "status" | "brand";

interface MonthGridProps {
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

interface MonthCalendarProps extends MonthGridProps {
  onMonth: (month: string) => void;
  /** Names the calendar for screen readers. */
  label: string;
}

const SHOWN_PER_DAY = 3;

/**
 * A month of phases, as the original portal's project calendar: Monday first
 * in English and Saturday first in Arabic, up to three phases a day (amber
 * while open, green once done) and dots on a phone. Choosing a day selects
 * it; choosing it again clears it.
 */
export function MonthCalendar({ month, onMonth, label, ...grid }: MonthCalendarProps) {
  const { t, i18n } = useTranslation();
  return (
    <section aria-label={label} className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[15px] font-bold" aria-live="polite">
          {monthTitle(month, dateLocaleOf(i18n.language))}
        </h3>
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={() => onMonth(shiftMonth(month, -1))}
            aria-label={t("projects.calendar.previous")}
          >
            <ChevronLeft className="rtl:rotate-180" aria-hidden />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onMonth(today().slice(0, 7))}>
            {t("projects.calendar.today")}
          </Button>
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={() => onMonth(shiftMonth(month, 1))}
            aria-label={t("projects.calendar.next")}
          >
            <ChevronRight className="rtl:rotate-180" aria-hidden />
          </Button>
        </div>
      </div>
      <MonthGrid month={month} {...grid} />
    </section>
  );
}

/** "November 2026", in the reading language. */
export function monthTitle(month: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

/** A day in full, as "Monday 23 November 2026". */
export function fullDate(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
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

interface DayCellProps {
  day: GridDay;
  entries: readonly CalendarEntry[];
  isToday: boolean;
  isSelected: boolean;
  inRange: boolean;
  mark: string | null;
  compact: boolean;
  tone: EntryTone;
  label: string;
  onToggle: () => void;
}

function DayCell({
  day,
  entries,
  isToday,
  isSelected,
  inRange,
  mark,
  compact,
  tone,
  label,
  onToggle,
}: DayCellProps) {
  const { t } = useTranslation();
  const shown = entries.slice(0, SHOWN_PER_DAY);
  const more = entries.length - shown.length;
  return (
    <div
      role="gridcell"
      aria-selected={isSelected}
      className="border-t border-s border-line first:border-s-0"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={isSelected}
        className={cn(
          "grid h-full w-full content-start gap-1 p-1 text-start outline-none focus-visible:ring-3 focus-visible:ring-brand/30 focus-visible:ring-inset",
          compact ? "min-h-12" : "min-h-24",
          inRange && "bg-brand-soft/50",
          !day.inMonth && "bg-canvas text-ink-muted",
          isSelected && "bg-brand-soft ring-2 ring-brand ring-inset",
        )}
      >
        {/* The name is spoken text, not the drawn day and chips, so it can say more than they show. */}
        <span className="sr-only">{mark ? `${label}. ${mark}` : label}</span>
        <span aria-hidden className="flex items-center justify-between gap-1">
          <span
            className={cn(
              "grid size-6 place-items-center rounded-full text-xs tabular-nums",
              isToday && "bg-brand font-bold text-brand-ink",
            )}
          >
            {day.day}
          </span>
          {mark && !compact && (
            <span className="truncate text-[10px] font-bold text-ink-muted">{mark}</span>
          )}
        </span>
        {compact ? (
          <span className="flex flex-wrap gap-0.5" aria-hidden>
            {entries.map((entry) => (
              <span key={entry.id} className={cn("size-1.5 rounded-full", dotTone(tone, entry))} />
            ))}
          </span>
        ) : (
          <span className="grid gap-0.5" aria-hidden>
            {shown.map((entry) => (
              <EntryChip key={entry.id} entry={entry} tone={tone} />
            ))}
            {more > 0 && (
              <span className="text-[11px] text-ink-muted">
                {t("projects.calendar.more", { count: more })}
              </span>
            )}
          </span>
        )}
      </button>
    </div>
  );
}

/** One entry on a day: its time, if it has one, then its title. */
export function EntryChip({ entry, tone }: { entry: CalendarEntry; tone: EntryTone }) {
  return (
    <span
      className={cn(
        "truncate rounded px-1.5 py-0.5 text-[11px] font-bold",
        entryTone(tone, entry),
        entry.pending && "border border-dashed border-current",
      )}
    >
      {entry.time && <span className="me-1 tabular-nums">{entry.time}</span>}
      <bdi>{entry.title}</bdi>
    </span>
  );
}

export function entryTone(tone: EntryTone, entry: CalendarEntry): string {
  if (entry.kind === "meeting")
    return entry.done ? "bg-success-soft text-success" : "bg-warn-soft text-warn";
  if (tone === "brand") return "bg-brand-soft text-ink";
  return entry.done ? "bg-success-soft text-success" : "bg-warn-soft text-warn";
}

function dotTone(tone: EntryTone, entry: CalendarEntry): string {
  if (entry.kind === "meeting") return entry.done ? "bg-success" : "bg-warn";
  if (tone === "brand") return "bg-brand";
  return entry.done ? "bg-success" : "bg-warn";
}

/** Weekday names from a known week: 4 January 1970 was a Sunday. */
export function weekdayName(locale: string, weekday: number, narrow: boolean): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: narrow ? "narrow" : "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(1970, 0, 4 + weekday)));
}
