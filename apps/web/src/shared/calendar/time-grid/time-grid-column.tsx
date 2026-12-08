import { useTranslation } from "react-i18next";
import { fullDate } from "../date-names";
import type { CalendarEntry } from "../calendar-entry";
import { cn } from "@/shared/lib/cn";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { TimeGridEntry } from "./time-grid-entry";
import {
  isClosed,
  rowsOf,
  timeOfMinute,
  type HourRange,
  type MinuteSpan,
  type PlacedEntry,
} from "./time-grid-layout";
import { heightOf, ROW_HEIGHT, topOf } from "./time-grid-size";

interface TimeGridColumnProps {
  date: string;
  hours: HourRange;
  placed: readonly PlacedEntry<CalendarEntry>[];
  /** The open part of the day, when the reader has hours; the rest is shaded. */
  open?: readonly MinuteSpan[];
  /** The current minute on today's column, or null. */
  nowMinute: number | null;
  /** Rows starting before this minute are in the past and can't be chosen. */
  pastUntil: number;
  onOpen: (entry: CalendarEntry) => void;
  onPickTime?: (day: string, time: string) => void;
}

/** One day's hours: its rows, its entries over them, and the current time. */
export function TimeGridColumn({
  date,
  hours,
  placed,
  open,
  nowMinute,
  pastUntil,
  onOpen,
  onPickTime,
}: TimeGridColumnProps) {
  const { i18n } = useTranslation();
  const showNow = nowMinute !== null && nowMinute >= hours.from * 60 && nowMinute <= hours.to * 60;
  return (
    <div
      role="group"
      aria-label={fullDate(date, dateLocaleOf(i18n.language))}
      className="relative min-w-0 border-s border-line"
    >
      {/* A pointer shortcut only: the New meeting button does the same from the keyboard. */}
      <div aria-hidden>
        {rowsOf(hours).map((row) => {
          const canPick = onPickTime && row >= pastUntil;
          return (
            <div
              key={row}
              data-slot-time={`${date}T${timeOfMinute(row)}`}
              style={{ height: ROW_HEIGHT }}
              onClick={canPick ? () => onPickTime(date, timeOfMinute(row)) : undefined}
              className={cn(
                "border-b border-line",
                row % 60 === 0 && "border-dashed",
                open && isClosed(row, open) && "bg-field",
                canPick && "cursor-pointer hover:bg-brand-soft",
              )}
            />
          );
        })}
      </div>
      {placed.map(({ entry, start, end, column, columns }) => (
        <TimeGridEntry
          key={entry.id}
          entry={entry}
          onOpen={onOpen}
          className="absolute"
          style={{
            top: topOf(start, hours),
            height: heightOf(end - start),
            insetInlineStart: `${(column / columns) * 100}%`,
            width: `${100 / columns}%`,
          }}
        />
      ))}
      {showNow && (
        <div
          aria-hidden
          style={{ top: topOf(nowMinute, hours) }}
          className="pointer-events-none absolute inset-x-0 border-t-2 border-danger"
        />
      )}
    </div>
  );
}
