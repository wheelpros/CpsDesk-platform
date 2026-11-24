import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { byDay, today } from "@/features/projects/calendar/calendar-grid";
import {
  fullDate,
  weekdayName,
  type CalendarEntry,
} from "@/features/projects/calendar/month-calendar";
import { cn } from "@/shared/lib/cn";
import { dateLocaleOf } from "@/shared/lib/dates";
import { TimeGridColumn } from "./time-grid-column";
import { TimeGridEntry } from "./time-grid-entry";
import {
  DAY_MINUTES,
  firstMinute,
  hoursFor,
  placeEntries,
  rowsOf,
  timeOfMinute,
  type HourRange,
  type MinuteSpan,
} from "./time-grid-layout";
import { ROW_HEIGHT, topOf } from "./time-grid-size";
import { useNow } from "./use-now";

/** What a page adds to the hours: what a click does, and when its reader is open. */
export interface TimeGridActions {
  onOpenMeeting: (id: string) => void;
  /** Starts something new at an empty time; left out for readers who can't. */
  onPickTime?: (day: string, time: string) => void;
  openHours?: (day: string) => MinuteSpan[];
}

interface TimeGridProps extends TimeGridActions {
  /** The days to draw: seven for the week, one for the day. */
  days: readonly string[];
  entries: readonly CalendarEntry[];
  selected: string;
  onSelect: (day: string) => void;
  label: string;
}

/**
 * Days side by side against the hours, each entry at its time and length.
 * Entries without a time sit in a row above.
 */
export function TimeGrid({
  days,
  entries,
  selected,
  onSelect,
  onOpenMeeting,
  onPickTime,
  openHours,
  label,
}: TimeGridProps) {
  const now = useNow();
  const scroller = useRef<HTMLDivElement>(null);
  const ofDay = byDay(entries);
  const placed = days.map((date) => placeEntries(ofDay.get(date) ?? []));
  const untimed = days.map((date) => (ofDay.get(date) ?? []).filter((entry) => !entry.time));
  const hours = hoursFor(placed.flat());
  const scrollTo = topOf(firstMinute(placed.flat()), hours);
  const shownDays = days.join();

  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scrollTo;
  }, [scrollTo, shownDays]);

  const todayDate = today(now);
  const minuteNow = now.getHours() * 60 + now.getMinutes();
  const pastUntil = (date: string) =>
    date < todayDate ? DAY_MINUTES : date === todayDate ? minuteNow : 0;
  const open = (entry: CalendarEntry) =>
    entry.kind === "meeting" ? onOpenMeeting(entry.id) : onSelect(entry.date);
  const template: CSSProperties = {
    gridTemplateColumns: `3.25rem repeat(${days.length}, minmax(${days.length > 1 ? "5rem" : "0"}, 1fr))`,
  };

  return (
    <div
      ref={scroller}
      role="group"
      aria-label={label}
      tabIndex={0}
      className="max-h-[36rem] overflow-auto rounded-control border border-line outline-none focus-visible:ring-3 focus-visible:ring-brand/30"
    >
      <div className={cn(days.length > 1 && "min-w-[38.25rem]")}>
        <div className="sticky top-0 z-20 bg-surface">
          <div style={template} className="grid border-b border-line">
            <span className="sticky start-0 z-10 bg-surface" />
            {days.map((date) => (
              <DayHeading
                key={date}
                date={date}
                count={ofDay.get(date)?.length ?? 0}
                isToday={date === todayDate}
                isSelected={date === selected}
                onSelect={onSelect}
              />
            ))}
          </div>
          {untimed.some((list) => list.length > 0) && (
            <AllDayRow days={days} untimed={untimed} template={template} onOpen={open} />
          )}
        </div>
        <div style={template} className="grid">
          <HourLabels hours={hours} />
          {days.map((date, index) => (
            <TimeGridColumn
              key={date}
              date={date}
              hours={hours}
              placed={placed[index]!}
              open={openHours?.(date)}
              nowMinute={date === todayDate ? minuteNow : null}
              pastUntil={pastUntil(date)}
              onOpen={open}
              onPickTime={onPickTime}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface DayHeadingProps {
  date: string;
  count: number;
  isToday: boolean;
  isSelected: boolean;
  onSelect: (day: string) => void;
}

function DayHeading({ date, count, isToday, isSelected, onSelect }: DayHeadingProps) {
  const { t, i18n } = useTranslation();
  const locale = dateLocaleOf(i18n.language);
  const summary = count ? t("meetings.calendar.on", { count }) : t("meetings.calendar.none");
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(date)}
      className={cn(
        "grid min-w-0 justify-items-center gap-0.5 border-s border-line px-1 py-1.5 text-xs font-bold outline-none focus-visible:ring-3 focus-visible:ring-brand/30 focus-visible:ring-inset",
        // The muted grey is too faint on the chosen day's tint.
        isSelected ? "bg-brand-soft text-ink" : "text-ink-muted",
      )}
    >
      <span className="sr-only">{`${fullDate(date, locale)}. ${summary}`}</span>
      <span aria-hidden className="max-w-full truncate">
        {weekdayName(locale, new Date(`${date}T00:00:00Z`).getUTCDay(), false)}
      </span>
      <span
        aria-hidden
        className={cn(
          "grid size-6 place-items-center rounded-full tabular-nums",
          isToday ? "bg-brand text-brand-ink" : "text-ink",
        )}
      >
        {Number(date.slice(8))}
      </span>
    </button>
  );
}

interface AllDayRowProps {
  days: readonly string[];
  untimed: readonly (readonly CalendarEntry[])[];
  template: CSSProperties;
  onOpen: (entry: CalendarEntry) => void;
}

function AllDayRow({ days, untimed, template, onOpen }: AllDayRowProps) {
  const { t } = useTranslation();
  return (
    <div style={template} className="grid border-b border-line">
      <span className="sticky start-0 z-10 bg-surface p-1 text-[11px] text-ink-muted">
        {t("dashboard.schedule.allDay")}
      </span>
      {days.map((date, index) => (
        <div
          key={date}
          className="grid max-h-24 min-w-0 content-start gap-0.5 overflow-y-auto border-s border-line p-0.5"
        >
          {untimed[index]!.map((entry) => (
            <TimeGridEntry key={entry.id} entry={entry} onOpen={onOpen} className="min-h-6" />
          ))}
        </div>
      ))}
    </div>
  );
}

function HourLabels({ hours }: { hours: HourRange }) {
  return (
    <div aria-hidden className="sticky start-0 z-10 bg-surface">
      {rowsOf(hours).map((row) => (
        <div
          key={row}
          style={{ height: ROW_HEIGHT }}
          className="px-1.5 pt-0.5 text-[11px] text-ink-muted tabular-nums"
        >
          {row % 60 === 0 && <span dir="ltr">{timeOfMinute(row)}</span>}
        </div>
      ))}
    </div>
  );
}
