import type { CalendarItem } from "@cpsdesk/contracts";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { monthOfDate, today } from "@/features/projects/calendar/calendar-grid";
import {
  fullDate,
  MonthGrid,
  monthTitle,
  type CalendarEntry,
} from "@/features/projects/calendar/month-calendar";
import { dateLocaleOf } from "@/shared/lib/dates";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { rangeOf, shiftDay, weekOf, type CalendarView } from "./calendar-range";
import { WeekGrid } from "./week-grid";

interface CalendarPanelProps {
  view: CalendarView;
  day: string;
  onDay: (day: string) => void;
  items: readonly CalendarItem[];
  weekStart: number;
  busy: boolean;
}

const toEntry = (item: CalendarItem): CalendarEntry => ({
  id: item.phaseId,
  title: item.title,
  date: item.date,
  time: item.time,
  done: item.isComplete,
});

/** The chosen view's title: the month, the week's span, or the day in full. */
function titleOf(view: CalendarView, day: string, weekStart: number, locale: string): string {
  if (view === "month") return monthTitle(monthOfDate(day), locale);
  if (view === "day") return fullDate(day, locale);
  const { from, to } = rangeOf("week", day, weekStart);
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`));
}

/** The client's project updates by month, week or day, with a way back to today. */
export function CalendarPanel({ view, day, onDay, items, weekStart, busy }: CalendarPanelProps) {
  const { t, i18n } = useTranslation();
  const title = titleOf(view, day, weekStart, dateLocaleOf(i18n.language));
  const entries = items.map(toEntry);
  return (
    <Card aria-labelledby="calendar-title" className="mb-5.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-4 tablet:px-6">
        <h2 id="calendar-title" className="text-[17px] font-bold" aria-live="polite">
          {title}
        </h2>
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={() => onDay(shiftDay(view, day, -1))}
            aria-label={t(`dashboard.calendar.previous.${view}`)}
          >
            <ChevronLeft className="rtl:rotate-180" aria-hidden />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onDay(today())}>
            {t("dashboard.calendar.today")}
          </Button>
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={() => onDay(shiftDay(view, day, 1))}
            aria-label={t(`dashboard.calendar.next.${view}`)}
          >
            <ChevronRight className="rtl:rotate-180" aria-hidden />
          </Button>
        </div>
      </div>
      <div aria-busy={busy} className="grid gap-3 px-3 py-4 tablet:px-6">
        {view === "month" ? (
          <MonthGrid
            month={monthOfDate(day)}
            entries={entries}
            selected={day}
            onSelect={(next) => next && onDay(next)}
            countLabel={(count) => t("dashboard.calendar.updatesOn", { count })}
            tone="brand"
          />
        ) : (
          <WeekGrid
            days={view === "week" ? weekOf(day, weekStart) : [day]}
            entries={entries}
            selected={day}
            onSelect={onDay}
            label={title}
          />
        )}
        <p className="flex items-center gap-2 text-xs text-ink-muted">
          <span aria-hidden className="size-2.5 rounded-full bg-brand" />
          {t("dashboard.calendar.legend")}
        </p>
      </div>
    </Card>
  );
}
