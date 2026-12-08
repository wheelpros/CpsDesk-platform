import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { byDay, today } from "../calendar-grid";
import type { CalendarEntry } from "../calendar-entry";
import { cn } from "@/shared/lib/cn";
import { TimeGridColumn } from "./time-grid-column";
import { DayHeading } from "./time-grid-heading";
import { AllDayRow, HourLabels } from "./time-grid-edges";
import {
  DAY_MINUTES,
  firstMinute,
  hoursFor,
  placeEntries,
  type MinuteSpan,
} from "./time-grid-layout";
import { topOf } from "./time-grid-size";
import { useNow } from "../use-now";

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
