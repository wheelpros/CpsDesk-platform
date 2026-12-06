import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { monthOfDate, today } from "./calendar-grid";
import { MonthGrid } from "./month/month-grid";
import { fullDate, monthTitle } from "./date-names";
import type { CalendarEntry } from "./calendar-entry";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { rangeOf, shiftDay, weekOf, type CalendarView } from "./calendar-range";
import { TimeGrid, type TimeGridActions } from "./time-grid/time-grid";
import { WeekList } from "./week-list";

interface CalendarPanelProps extends TimeGridActions {
  view: CalendarView;
  day: string;
  onDay: (day: string) => void;
  entries: readonly CalendarEntry[];
  weekStart: number;
  busy: boolean;
  /** What the colours mean, under the grid. */
  legend: ReactNode;
}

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

/** Dated entries by month, week or day, with a way back to today. */
export function CalendarPanel({
  view,
  day,
  onDay,
  entries,
  weekStart,
  busy,
  legend,
  ...actions
}: CalendarPanelProps) {
  const { t, i18n } = useTranslation();
  const isPhone = useIsPhone();
  const title = titleOf(view, day, weekStart, dateLocaleOf(i18n.language));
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
            countLabel={(count) => t("meetings.calendar.on", { count })}
            tone="brand"
          />
        ) : view === "week" && isPhone ? (
          <WeekList
            days={weekOf(day, weekStart)}
            entries={entries}
            selected={day}
            onSelect={onDay}
            label={title}
          />
        ) : (
          <TimeGrid
            {...actions}
            days={view === "week" ? weekOf(day, weekStart) : [day]}
            entries={entries}
            selected={day}
            onSelect={onDay}
            label={title}
          />
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
          {legend}
        </div>
      </div>
    </Card>
  );
}
