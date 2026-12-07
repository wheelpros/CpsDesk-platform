import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import type { CalendarEntry } from "../calendar-entry";
import { TimeGridEntry } from "./time-grid-entry";
import { rowsOf, timeOfMinute, type HourRange } from "./time-grid-layout";
import { ROW_HEIGHT } from "./time-grid-size";

interface AllDayRowProps {
  days: readonly string[];
  untimed: readonly (readonly CalendarEntry[])[];
  template: CSSProperties;
  onOpen: (entry: CalendarEntry) => void;
}

export function AllDayRow({ days, untimed, template, onOpen }: AllDayRowProps) {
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

export function HourLabels({ hours }: { hours: HourRange }) {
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
