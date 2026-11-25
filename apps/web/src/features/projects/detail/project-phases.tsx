import { useQuery } from "@tanstack/react-query";
import type { StaffProject } from "@cpsdesk/contracts";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/dates";
import { Button } from "@/shared/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { monthOfDate } from "@/shared/calendar/calendar-grid";
import { MonthCalendar } from "@/shared/calendar/month-calendar";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { staffPhasePageQuery } from "../projects-queries";
import { PhaseCard } from "./phase-card";

/**
 * The month calendar and the phases under it. The calendar opens on the
 * project's first month; picking a day narrows the cards to it.
 */
export function ProjectPhases({ project }: { project: StaffProject }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const [month, setMonth] = useState(() => monthOfDate(project.startDate));
  const [day, setDay] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [day]);
  const phases = useQuery(staffPhasePageQuery(project.id, { page, day, month }));

  return (
    <>
      <Card aria-labelledby="project-calendar" className="mb-5.5">
        <CardHeader>
          <div>
            <CardTitle id="project-calendar">{t("projects.calendar.title")}</CardTitle>
            <CardDescription>{t("projects.calendar.subtitle")}</CardDescription>
          </div>
        </CardHeader>
        <div className="px-3 py-4 tablet:px-6">
          <MonthCalendar
            label={t("projects.calendar.title")}
            month={month}
            onMonth={setMonth}
            entries={(phases.data?.calendar ?? []).map((phase) => ({
              id: phase.id,
              title: phase.title,
              date: phase.date,
              done: phase.isComplete,
              pending: phase.visibility !== "published",
            }))}
            range={{ start: project.startDate, end: project.endDate }}
            selected={day}
            onSelect={setDay}
          />
        </div>
      </Card>
      <Card aria-labelledby="project-phases">
        <CardHeader>
          <div>
            <CardTitle id="project-phases">{t("projects.phases.title")}</CardTitle>
            <CardDescription>
              {day
                ? t("projects.phases.onDay", { date: formatDate(day) })
                : t("projects.phases.subtitle")}
            </CardDescription>
          </div>
          {day && (
            <Button variant="secondary" size="sm" onClick={() => setDay(null)}>
              {t("projects.phases.showAll")}
            </Button>
          )}
        </CardHeader>
        <div aria-busy={phases.isFetching} aria-live="polite">
          {phases.isPending && <LoadingRows />}
          {phases.isError && !phases.data && (
            <p role="alert" className="px-6 py-7 text-center text-danger">
              {t("errors.loadFailed")}
            </p>
          )}
          {phases.data?.items.length === 0 && (
            <p className="px-6 py-10 text-center text-ink-muted">
              {t(day ? "projects.phases.noneOnDay" : "projects.phases.none")}
            </p>
          )}
          {phases.data && phases.data.items.length > 0 && (
            <ul className="grid gap-4 px-4 py-5 tablet:grid-cols-2 tablet:px-6 wide:grid-cols-3">
              {phases.data.items.map((phase) => (
                <li key={phase.id}>
                  <PhaseCard
                    phase={phase}
                    projectId={project.id}
                    clientName={project.client.name}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
        {phases.data && (
          <ListPager
            page={phases.data.page}
            pageSize={phases.data.pageSize}
            total={phases.data.total}
            onPage={setPage}
            label={t("projects.phases.title")}
          />
        )}
      </Card>
    </>
  );
}
