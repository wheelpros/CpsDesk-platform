import { useTranslation } from "react-i18next";
import { MonthCalendar } from "@/shared/calendar/month/month-calendar";
import type { CalendarEntry } from "@/shared/calendar/calendar-entry";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";

interface PhaseCalendarCardProps {
  id: string;
  hint: string;
  project: { startDate: string; endDate: string };
  month: string;
  onMonth: (month: string) => void;
  entries: readonly CalendarEntry[];
  day: string | null;
  onDay: (day: string | null) => void;
}

/** A project's phases by month; picking a day narrows the list under it. */
export function PhaseCalendarCard({
  id,
  hint,
  project,
  month,
  onMonth,
  entries,
  day,
  onDay,
}: PhaseCalendarCardProps) {
  const { t } = useTranslation();
  return (
    <Card aria-labelledby={id} className="mb-5.5">
      <CardHeader>
        <div>
          <CardTitle id={id}>{t("projects.calendar.title")}</CardTitle>
          <CardDescription>{hint}</CardDescription>
        </div>
      </CardHeader>
      <div className="px-3 py-4 tablet:px-6">
        <MonthCalendar
          label={t("projects.calendar.title")}
          month={month}
          onMonth={onMonth}
          entries={entries}
          range={{ start: project.startDate, end: project.endDate }}
          selected={day}
          onSelect={onDay}
        />
      </div>
    </Card>
  );
}
