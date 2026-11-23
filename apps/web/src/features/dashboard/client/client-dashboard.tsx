import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { today, weekStartFor } from "@/features/projects/calendar/calendar-grid";
import { LoadFailure } from "@/features/projects/load-failure";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { clientCalendarQuery } from "../dashboard-queries";
import { HEADER_ROW, HEADER_TABS } from "../header-tabs";
import { CalendarPanel } from "./calendar-panel";
import { CALENDAR_VIEWS, rangeOf, type CalendarView } from "./calendar-range";
import { DailySchedule } from "./daily-schedule";

/**
 * The client's dashboard: their project updates on a calendar by day, week
 * or month, and the chosen day's schedule under it.
 */
export function ClientDashboard() {
  const { t, i18n } = useTranslation();
  const [view, setView] = useState<CalendarView>("month");
  const [day, setDay] = useState(() => today());
  const weekStart = weekStartFor(i18n.language);
  const { from, to } = rangeOf(view, day, weekStart);
  const calendar = useQuery(clientCalendarQuery(from, to));
  const items = calendar.data?.items ?? [];

  return (
    <Tabs value={view} onValueChange={(next) => setView(next as CalendarView)} asChild>
      <section>
        <PageHeader
          title={t("nav.dashboard")}
          description={t("dashboard.subtitle.client")}
          actionsClassName={HEADER_ROW}
          actions={
            <TabsList aria-label={t("dashboard.calendar.views")} className={HEADER_TABS}>
              {CALENDAR_VIEWS.map((option) => (
                <TabsTrigger key={option} value={option}>
                  {t(`dashboard.calendar.${option}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          }
        />
        {CALENDAR_VIEWS.map((option) => (
          <TabsContent key={option} value={option}>
            {calendar.isError && !calendar.data ? (
              <LoadFailure error={calendar.error} />
            ) : (
              <>
                <CalendarPanel
                  view={option}
                  day={day}
                  onDay={setDay}
                  items={items}
                  weekStart={weekStart}
                  busy={calendar.isFetching}
                />
                <DailySchedule day={day} items={items} />
              </>
            )}
          </TabsContent>
        ))}
      </section>
    </Tabs>
  );
}
