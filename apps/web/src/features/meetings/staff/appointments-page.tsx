import type { Meeting } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Link2, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCan } from "@/features/auth/use-session";
import { CalendarLegend } from "@/features/dashboard/client/calendar-legend";
import { CalendarPanel } from "@/features/dashboard/client/calendar-panel";
import {
  CALENDAR_VIEWS,
  rangeOf,
  type CalendarView,
} from "@/features/dashboard/client/calendar-range";
import { HEADER_TABS } from "@/features/dashboard/header-tabs";
import { today, weekStartFor } from "@/features/projects/calendar/calendar-grid";
import { fullDate } from "@/features/projects/calendar/month-calendar";
import { LoadFailure } from "@/features/projects/load-failure";
import { dateLocaleOf } from "@/shared/lib/dates";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { AvailabilityDialog } from "../availability-dialog";
import { BookingLinkDialog } from "../booking-link-dialog";
import { BookingLinksList } from "../booking-links-list";
import { isLive, meetingEntry, onDay } from "../meeting-entries";
import { MeetingFormDialog, type MeetingStart } from "../meeting-form-dialog";
import { MeetingList } from "../meeting-list";
import {
  availabilityQuery,
  meetingsBetweenQuery,
  upcomingMeetingsQuery,
} from "../meetings-queries";
import { openHoursOn } from "../open-hours";
import { useMeetingDialogs } from "../use-meeting-dialogs";

type ListTab = "needs" | "waiting" | "upcoming" | "links";

/** ?meeting= from an email opens that meeting once its list arrives. */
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

interface FormState {
  open: boolean;
  meeting: Meeting | null;
  /** Where on the calendar a new meeting was started, if it was. */
  start: MeetingStart | null;
}
const CLOSED_FORM: FormState = { open: false, meeting: null, start: null };

/**
 * The staff Appointments page: the calendar on top, the chosen day's
 * meetings under it, then what waits on whom, and the booking links sent.
 */
export function AppointmentsPage() {
  const { t, i18n } = useTranslation();
  const [view, setView] = useState<CalendarView>("week");
  const [day, setDay] = useState(() => today());
  const [tab, setTab] = useState<ListTab>("needs");
  const [form, setForm] = useState<FormState>(CLOSED_FORM);
  const [availabilityOpen, setAvailabilityOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const weekStart = weekStartFor(i18n.language);
  const { from, to } = rangeOf(view, day, weekStart);
  const calendar = useQuery(meetingsBetweenQuery("staff", from, to));
  const canBook = useCan()("calendar.use");
  const availability = useQuery({ ...availabilityQuery, enabled: canBook }).data;
  const hours = availability?.saved ? availability : undefined;
  const upcoming = useQuery(upcomingMeetingsQuery("staff"));
  const { openDetails, onAction, dialogs } = useMeetingDialogs("staff", (meeting) =>
    setForm({ open: true, meeting, start: null }),
  );
  useLinkedMeeting(upcoming.data?.items, openDetails);

  const inRange = (calendar.data?.items ?? []).filter(isLive);
  const openMeeting = (id: string) => {
    const meeting = inRange.find((m) => m.id === id);
    if (meeting) openDetails(meeting);
  };
  const all = upcoming.data?.items ?? [];
  const lists: Record<Exclude<ListTab, "links">, Meeting[]> = {
    needs: all.filter((m) => m.viewerState === "needs_answer"),
    waiting: all.filter((m) => m.viewerState === "waiting_on_them"),
    upcoming: all.filter((m) => m.viewerState === "confirmed"),
  };
  const dayTitle = fullDate(day, dateLocaleOf(i18n.language));

  return (
    <section>
      <PageHeader
        title={t("nav.appointments")}
        description={t("meetings.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setAvailabilityOpen(true)}>
              <CalendarClock aria-hidden />
              {t("meetings.availability")}
            </Button>
            <Button variant="secondary" onClick={() => setLinkOpen(true)}>
              <Link2 aria-hidden />
              {t("meetings.bookingLink")}
            </Button>
            <Button onClick={() => setForm({ ...CLOSED_FORM, open: true })}>
              <Plus aria-hidden />
              {t("meetings.new")}
            </Button>
          </div>
        }
      />
      {calendar.isError && !calendar.data ? (
        <LoadFailure error={calendar.error} />
      ) : (
        <Tabs value={view} onValueChange={(next) => setView(next as CalendarView)}>
          <TabsList aria-label={t("dashboard.calendar.views")} className={`${HEADER_TABS} mb-3`}>
            {CALENDAR_VIEWS.map((option) => (
              <TabsTrigger key={option} value={option}>
                {t(`dashboard.calendar.${option}`)}
              </TabsTrigger>
            ))}
          </TabsList>
          {CALENDAR_VIEWS.map((option) => (
            <TabsContent key={option} value={option}>
              <CalendarPanel
                view={option}
                day={day}
                onDay={setDay}
                entries={inRange.map(meetingEntry)}
                weekStart={weekStart}
                onOpenMeeting={openMeeting}
                onPickTime={
                  canBook
                    ? (date, time) => setForm({ open: true, meeting: null, start: { date, time } })
                    : undefined
                }
                openHours={hours && ((date) => openHoursOn(hours, date))}
                busy={calendar.isFetching}
                legend={
                  <CalendarLegend
                    show={
                      hours && option !== "month"
                        ? ["meetings", "pending", "closed"]
                        : ["meetings", "pending"]
                    }
                  />
                }
              />
            </TabsContent>
          ))}
        </Tabs>
      )}

      <Card aria-labelledby="day-meetings-title" className="mb-5.5">
        <CardHeader>
          <div>
            <CardTitle id="day-meetings-title">{t("dashboard.schedule.title")}</CardTitle>
            <CardDescription>{dayTitle}</CardDescription>
          </div>
        </CardHeader>
        <div className="px-4 py-4 tablet:px-6">
          <MeetingList
            meetings={onDay(inRange, day)}
            side="staff"
            empty={t("meetings.empty.day")}
            onOpen={openDetails}
            onAction={onAction}
          />
        </div>
      </Card>

      <Card aria-labelledby="meeting-lists-title">
        <Tabs value={tab} onValueChange={(next) => setTab(next as ListTab)}>
          <CardHeader className="flex-wrap gap-3">
            <CardTitle id="meeting-lists-title" className="sr-only">
              {t("meetings.tabs.label")}
            </CardTitle>
            <TabsList aria-label={t("meetings.tabs.label")} className="max-w-full overflow-x-auto">
              {(["needs", "waiting", "upcoming"] as const).map((key) => (
                <TabsTrigger key={key} value={key} className="gap-1.5">
                  {t(`meetings.tabs.${key}`)}
                  {upcoming.data && (
                    <Badge variant="count" size="sm">
                      {lists[key].length}
                    </Badge>
                  )}
                </TabsTrigger>
              ))}
              <TabsTrigger value="links">{t("meetings.tabs.links")}</TabsTrigger>
            </TabsList>
          </CardHeader>
          <div className="px-4 py-4 tablet:px-6">
            {upcoming.isError ? (
              <LoadFailure error={upcoming.error} />
            ) : (
              (["needs", "waiting", "upcoming"] as const).map((key) => (
                <TabsContent key={key} value={key}>
                  <MeetingList
                    meetings={lists[key]}
                    side="staff"
                    empty={t(`meetings.empty.${key}`)}
                    onOpen={openDetails}
                    onAction={onAction}
                  />
                </TabsContent>
              ))
            )}
            <TabsContent value="links">
              <BookingLinksList />
            </TabsContent>
          </div>
        </Tabs>
      </Card>

      {dialogs}
      <MeetingFormDialog
        open={form.open}
        meeting={form.meeting}
        start={form.start}
        onOpenChange={(open) => setForm((f) => ({ ...f, open }))}
      />
      <AvailabilityDialog open={availabilityOpen} onOpenChange={setAvailabilityOpen} />
      <BookingLinkDialog open={linkOpen} onOpenChange={setLinkOpen} />
    </section>
  );
}
