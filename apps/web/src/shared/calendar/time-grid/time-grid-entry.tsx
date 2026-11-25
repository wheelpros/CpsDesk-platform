import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { entryTone } from "../entry-tone";
import type { CalendarEntry } from "../calendar-entry";
import { cn } from "@/shared/lib/cn";

interface TimeGridEntryProps {
  entry: CalendarEntry;
  onOpen: (entry: CalendarEntry) => void;
  className?: string;
  style?: CSSProperties;
}

/** One entry on the hour grid, named by its time, title and status. */
export function TimeGridEntry({ entry, onOpen, className, style }: TimeGridEntryProps) {
  const { t } = useTranslation();
  const status =
    entry.kind !== "meeting"
      ? t("dashboard.schedule.kind")
      : entry.done
        ? t("meetings.state.staff.confirmed")
        : t("meetings.calendar.legendPending");
  return (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      style={style}
      className={cn(
        "flex flex-col items-start overflow-hidden rounded border px-1.5 py-0.5 text-start text-[11px] leading-4 font-bold outline-none focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-brand/30 focus-visible:ring-inset",
        entryTone("brand", entry),
        entry.pending ? "border-dashed border-current" : "border-surface",
        className,
      )}
    >
      <span className="w-full">
        {entry.time ? (
          <span dir="ltr" className="tabular-nums">
            {entry.time}
          </span>
        ) : (
          <span className="sr-only">{t("dashboard.schedule.allDay")}</span>
        )}{" "}
        <bdi>{entry.title}</bdi>
        <span className="sr-only">. {status}</span>
      </span>
    </button>
  );
}
