import type { CalendarItem, TimedMeeting } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { MeetingBadge } from "@/features/meetings/details/meeting-badge";
import { clockOf } from "@/features/meetings/meeting-time";
import { fullDate } from "@/shared/calendar/date-names";
import { dateLocaleOf } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";

interface DailyScheduleProps {
  day: string;
  items: readonly CalendarItem[];
  meetings?: readonly TimedMeeting[];
  onOpenMeeting?: (meeting: TimedMeeting) => void;
}

type Row =
  | { kind: "update"; time: string | null; item: CalendarItem }
  | { kind: "meeting"; time: string; meeting: TimedMeeting };

/** The chosen day's updates and meetings in time order, each opening its page or details. */
export function DailySchedule({ day, items, meetings = [], onOpenMeeting }: DailyScheduleProps) {
  const { t, i18n } = useTranslation();
  const date = fullDate(day, dateLocaleOf(i18n.language));
  const rows: Row[] = [
    ...items
      .filter((item) => item.date === day)
      .map((item): Row => ({ kind: "update", time: item.time, item })),
    ...meetings.map((meeting): Row => ({
      kind: "meeting",
      time: clockOf(meeting.startsAt),
      meeting,
    })),
  ].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
  return (
    <Card aria-labelledby="daily-schedule-title">
      <CardHeader>
        <div>
          <CardTitle id="daily-schedule-title">{t("dashboard.schedule.title")}</CardTitle>
          <CardDescription>{date}</CardDescription>
        </div>
      </CardHeader>
      {rows.length === 0 ? (
        <p className="px-4 py-8 text-center text-[13px] text-ink-muted tablet:px-6">
          {t("dashboard.schedule.nothing", { date })}
        </p>
      ) : (
        <ul className="grid gap-2 px-4 py-4 tablet:px-6">
          {rows.map((row) =>
            row.kind === "update" ? (
              <ScheduleRow key={row.item.phaseId} item={row.item} />
            ) : (
              <MeetingRow key={row.meeting.id} meeting={row.meeting} onOpen={onOpenMeeting} />
            ),
          )}
        </ul>
      )}
    </Card>
  );
}

const ROW = "flex flex-wrap items-center gap-3 rounded-xl border border-line px-3.5 py-3";
const TIME = "w-16 shrink-0 text-[13px] font-bold tabular-nums";

function ScheduleRow({ item }: { item: CalendarItem }) {
  const { t } = useTranslation();
  return (
    <li className={ROW}>
      <span className={TIME}>{item.time ?? t("dashboard.schedule.allDay")}</span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate font-bold">
          <bdi>{item.title}</bdi>
        </span>
        <span className="truncate text-xs text-ink-muted">
          {t("dashboard.schedule.kind")} · <bdi>{item.projectTitle}</bdi>
        </span>
      </span>
      <Button asChild variant="secondary" size="sm" className="w-full tablet:w-auto">
        <Link
          to="/projects/$id/phases/$phaseId"
          params={{ id: item.projectId, phaseId: item.phaseId }}
        >
          {t("dashboard.schedule.open")}
        </Link>
      </Button>
    </li>
  );
}

function MeetingRow({
  meeting,
  onOpen,
}: {
  meeting: TimedMeeting;
  onOpen?: (meeting: TimedMeeting) => void;
}) {
  const { t } = useTranslation();
  return (
    <li className={ROW}>
      <span className={TIME}>{clockOf(meeting.startsAt)}</span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate font-bold">
            <bdi>{meeting.topic}</bdi>
          </span>
          <MeetingBadge meeting={meeting} side="client" />
        </span>
        <span className="truncate text-xs text-ink-muted">
          {t("meetings.schedule.meeting")}
          {meeting.host && (
            <>
              {" · "}
              <bdi>{meeting.host.name}</bdi>
            </>
          )}
        </span>
      </span>
      {onOpen && (
        <Button
          variant="secondary"
          size="sm"
          className="w-full tablet:w-auto"
          onClick={() => onOpen(meeting)}
        >
          {t("meetings.actions.details")}
        </Button>
      )}
    </li>
  );
}
