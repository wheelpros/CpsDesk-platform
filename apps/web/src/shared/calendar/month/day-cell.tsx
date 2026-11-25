import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import type { GridDay } from "../calendar-grid";
import type { CalendarEntry } from "../calendar-entry";
import { type EntryTone, dotTone } from "../entry-tone";
import { EntryChip } from "../entry-chip";

const SHOWN_PER_DAY = 3;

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

export function DayCell({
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
