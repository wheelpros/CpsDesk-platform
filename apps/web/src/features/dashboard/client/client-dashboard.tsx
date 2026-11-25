import type { Meeting } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { CalendarPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { RequestMeetingDialog } from "@/features/meetings/client/request-meeting-dialog";
import { WaitingOnYou } from "@/features/meetings/client/waiting-on-you";
import { YourMeetings } from "@/features/meetings/client/your-meetings";
import { isLive, meetingEntry, onDay } from "@/features/meetings/meeting-entries";
import { meetingsBetweenQuery, upcomingMeetingsQuery } from "@/features/meetings/meetings-queries";
import { useMeetingDialogs } from "@/features/meetings/use-meeting-dialogs";
import { today, weekStartFor } from "@/shared/calendar/calendar-grid";
import type { CalendarEntry } from "@/shared/calendar/month-calendar";
import { LoadFailure } from "@/shared/ui/load-failure";
import { Button } from "@/shared/ui/button";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { clientCalendarQuery } from "../dashboard-queries";
import { HEADER_TABS } from "@/shared/ui/header-tabs";
import { CalendarLegend } from "@/shared/calendar/calendar-legend";
import { CalendarPanel } from "@/shared/calendar/calendar-panel";
import { CALENDAR_VIEWS, rangeOf, type CalendarView } from "@/shared/calendar/calendar-range";
import { DailySchedule } from "./daily-schedule";

/** ?meeting= from an email opens that meeting once the client's meetings arrive. */
function useLinkedMeeting(
  meetings: readonly Meeting[] | undefined,
  open: (meeting: Meeting) => void,
) {
  const [linked, setLinked] = useState(() =>
    new URLSearchParams(window.location.search).get("meeting"),
  );
  useEffect(() => {
    if (!linked || !meetings) return;
    const found = meetings.find((m) => m.id === linked);
    if (found) open(found);
    setLinked(null);
  }, [linked, meetings, open]);
}

/**
 * The client's dashboard, as the original portal kept it: the calendar, then
 * the chosen day's schedule. Under them, what waits on the client and their
 * meetings, with a button to ask for one.
 */
export function ClientDashboard() {
  const { t, i18n } = useTranslation();
  const [view, setView] = useState<CalendarView>("month");
  const [day, setDay] = useState(() => today());
  const [request, setRequest] = useState<{ open: boolean; meeting: Meeting | null }>({
    open: false,
    meeting: null,
  });
  const weekStart = weekStartFor(i18n.language);
  const { from, to } = rangeOf(view, day, weekStart);
  const calendar = useQuery(clientCalendarQuery(from, to));
  const meetings = useQuery(meetingsBetweenQuery("client", from, to));
  const upcoming = useQuery(upcomingMeetingsQuery("client"));
  const { openDetails, onAction, dialogs } = useMeetingDialogs("client", (meeting) =>
    setRequest({ open: true, meeting }),
  );
  useLinkedMeeting(upcoming.data?.items, openDetails);

  const items = calendar.data?.items ?? [];
  const live = (meetings.data?.items ?? []).filter(isLive);
  const entries: CalendarEntry[] = [
    ...items.map((item) => ({
      id: item.phaseId,
      title: item.title,
      date: item.date,
      time: item.time,
      done: item.isComplete,
    })),
    ...live.map(meetingEntry),
  ];
  const openMeeting = (id: string) => {
    const meeting = live.find((m) => m.id === id);
    if (meeting) openDetails(meeting);
  };
  const coming = upcoming.data?.items ?? [];

  return (
    <section>
      <Tabs value={view} onValueChange={(next) => setView(next as CalendarView)}>
        <PageHeader
          title={t("nav.dashboard")}
          description={t("dashboard.subtitle.client")}
          actions={
            <div className="flex w-full flex-wrap items-center gap-2 tablet:w-auto">
              <TabsList aria-label={t("dashboard.calendar.views")} className={HEADER_TABS}>
                {CALENDAR_VIEWS.map((option) => (
                  <TabsTrigger key={option} value={option}>
                    {t(`dashboard.calendar.${option}`)}
                  </TabsTrigger>
                ))}
              </TabsList>
              <Button
                className="w-full tablet:w-auto"
                onClick={() => setRequest({ open: true, meeting: null })}
              >
                <CalendarPlus aria-hidden />
                {t("meetings.request")}
              </Button>
            </div>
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
                  entries={entries}
                  onOpenMeeting={openMeeting}
                  weekStart={weekStart}
                  busy={calendar.isFetching || meetings.isFetching}
                  legend={<CalendarLegend show={["updates", "meetings", "pending"]} />}
                />
                <DailySchedule
                  day={day}
                  items={items}
                  meetings={onDay(live, day)}
                  onOpenMeeting={openDetails}
                />
              </>
            )}
          </TabsContent>
        ))}
      </Tabs>
      <div className="mt-5.5">
        <WaitingOnYou
          meetings={coming.filter((m) => m.viewerState === "needs_answer")}
          onOpen={openDetails}
          onAction={onAction}
        />
      </div>
      {upcoming.isError ? (
        <LoadFailure error={upcoming.error} />
      ) : (
        <YourMeetings meetings={coming} onOpen={openDetails} onAction={onAction} />
      )}
      {dialogs}
      <RequestMeetingDialog
        open={request.open}
        meeting={request.meeting}
        onOpenChange={(open) => setRequest((r) => ({ ...r, open }))}
      />
    </section>
  );
}
