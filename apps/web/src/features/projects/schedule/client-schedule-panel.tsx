import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ScheduledPhase } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { monthOfDate, today } from "@/shared/calendar/calendar-grid";
import { MonthCalendar } from "@/shared/calendar/month/month-calendar";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { DoneBadge, VisibilityTag } from "../project-labels";
import { clientScheduleQuery } from "../projects-queries";

/**
 * On a client's profile, as the original user-details.html: the month of the
 * client's dated phases, and the chosen day's list, each opening its phase.
 * Phases the client can't see yet are drawn dashed, and only for staff who
 * may see them.
 */
export function ClientSchedulePanel({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const [day, setDay] = useState<string | null>(null);
  const [month, setMonth] = useState(() => monthOfDate(today()));
  const schedule = useQuery(clientScheduleQuery(clientId, month));
  const items = schedule.data?.items ?? [];
  const visibleItems = day ? items.filter((item) => item.date === day) : items;

  return (
    <>
      <Card aria-labelledby="client-appointments" className="mb-5.5">
        <CardHeader>
          <div>
            <CardTitle id="client-appointments">{t("projects.schedule.appointments")}</CardTitle>
            <CardDescription>{t("projects.schedule.appointmentsHint")}</CardDescription>
          </div>
        </CardHeader>
        <div className="px-3 py-4 tablet:px-6">
          {schedule.isError && !schedule.data ? (
            <LoadFailure error={schedule.error} />
          ) : (
            <MonthCalendar
              label={t("projects.schedule.appointments")}
              month={month}
              onMonth={(next) => {
                setMonth(next);
                setDay(null);
              }}
              entries={items.map((item) => ({
                id: item.id,
                title: item.title,
                date: item.date,
                done: item.isComplete,
                pending: item.visibility !== "published",
              }))}
              selected={day}
              onSelect={setDay}
            />
          )}
        </div>
      </Card>
      <Card aria-labelledby="client-schedule" className="mb-5.5">
        <CardHeader>
          <div>
            <CardTitle id="client-schedule">
              {t(day ? "projects.schedule.daily" : "projects.schedule.monthly")}
            </CardTitle>
            <CardDescription>
              {day ? formatDate(day) : t("projects.schedule.wholeMonth")}
            </CardDescription>
          </div>
        </CardHeader>
        <div aria-busy={schedule.isFetching} aria-live="polite">
          {schedule.isPending && <LoadingRows rows={2} />}
          {schedule.data && visibleItems.length === 0 && (
            <p className="px-6 py-6 text-[13px] text-ink-muted">
              {t(day ? "projects.schedule.nothing" : "projects.schedule.nothingThisMonth")}
            </p>
          )}
          {visibleItems.length > 0 && (
            <ul className="grid gap-2 px-4 py-4 tablet:px-6">
              {visibleItems.map((item) => (
                <ScheduleRow key={item.id} item={item} />
              ))}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}

function ScheduleRow({ item }: { item: ScheduledPhase }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <li>
      <Link
        to="/projects/$id/phases/$phaseId"
        params={{ id: item.projectId, phaseId: item.id }}
        className={cn(
          "flex flex-wrap items-center gap-3 rounded-xl border border-line px-3.5 py-3 hover:bg-nav-hover",
          item.visibility !== "published" && "border-dashed",
        )}
      >
        <span className="w-14 shrink-0 text-[13px] font-bold tabular-nums">
          {item.time ?? t("projects.schedule.allDay")}
        </span>
        <span className="grid min-w-0 flex-1">
          <span className="truncate font-bold">
            <bdi>{item.title}</bdi>
          </span>
          <span className="truncate text-xs text-ink-muted">
            <bdi>{item.projectTitle}</bdi> · {formatDate(item.date)}
          </span>
        </span>
        <VisibilityTag visibility={item.visibility} />
        <DoneBadge done={item.isComplete} />
      </Link>
    </li>
  );
}
