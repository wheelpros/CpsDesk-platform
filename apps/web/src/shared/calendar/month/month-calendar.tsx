import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { shiftMonth, today } from "../calendar-grid";
import { monthTitle } from "../date-names";
import { MonthGrid, type MonthGridProps } from "./month-grid";

interface MonthCalendarProps extends MonthGridProps {
  onMonth: (month: string) => void;
  /** Names the calendar for screen readers. */
  label: string;
}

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
