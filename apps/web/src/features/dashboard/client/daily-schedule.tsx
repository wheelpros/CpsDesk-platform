import type { CalendarItem } from "@cpsdesk/contracts";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { fullDate } from "@/features/projects/calendar/month-calendar";
import { dateLocaleOf } from "@/shared/lib/dates";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";

/** The chosen day's updates in time order, each opening its page. */
export function DailySchedule({ day, items }: { day: string; items: readonly CalendarItem[] }) {
  const { t, i18n } = useTranslation();
  const date = fullDate(day, dateLocaleOf(i18n.language));
  const ofDay = items.filter((item) => item.date === day);
  return (
    <Card aria-labelledby="daily-schedule-title">
      <CardHeader>
        <div>
          <CardTitle id="daily-schedule-title">{t("dashboard.schedule.title")}</CardTitle>
          <CardDescription>{date}</CardDescription>
        </div>
      </CardHeader>
      {ofDay.length === 0 ? (
        <p className="px-4 py-8 text-center text-[13px] text-ink-muted tablet:px-6">
          {t("dashboard.schedule.nothing", { date })}
        </p>
      ) : (
        <ul className="grid gap-2 px-4 py-4 tablet:px-6">
          {ofDay.map((item) => (
            <ScheduleRow key={item.phaseId} item={item} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function ScheduleRow({ item }: { item: CalendarItem }) {
  const { t } = useTranslation();
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-3.5 py-3">
      <span className="w-16 shrink-0 text-[13px] font-bold tabular-nums">
        {item.time ?? t("dashboard.schedule.allDay")}
      </span>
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
