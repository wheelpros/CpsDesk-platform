import { cn } from "@/shared/lib/cn";
import type { CalendarEntry } from "./calendar-entry";
import { entryTone, type EntryTone } from "./entry-tone";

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
