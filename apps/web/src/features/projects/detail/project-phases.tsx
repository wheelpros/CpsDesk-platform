import { useQuery } from "@tanstack/react-query";
import type { StaffProject } from "@cpsdesk/contracts";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { monthOfDate } from "@/shared/calendar/calendar-grid";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { PhaseCalendarCard } from "../phase-calendar-card";
import { PhaseListHeader } from "../phase-list-header";
import { staffPhasePageQuery } from "../projects-queries";
import { PhaseCard } from "./phase-card";

/**
 * The month calendar and the phases under it. The calendar opens on the
 * project's first month; picking a day narrows the cards to it.
 */
export function ProjectPhases({ project }: { project: StaffProject }) {
  const { t } = useTranslation();
  const [month, setMonth] = useState(() => monthOfDate(project.startDate));
  const [day, setDay] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [day]);
  const phases = useQuery(staffPhasePageQuery(project.id, { page, day, month }));

  return (
    <>
      <PhaseCalendarCard
        id="project-calendar"
        hint={t("projects.calendar.subtitle")}
        project={project}
        month={month}
        onMonth={setMonth}
        entries={(phases.data?.calendar ?? []).map((phase) => ({
          id: phase.id,
          title: phase.title,
          date: phase.date,
          done: phase.isComplete,
          pending: phase.visibility !== "published",
        }))}
        day={day}
        onDay={setDay}
      />
      <Card aria-labelledby="project-phases">
        <PhaseListHeader
          id="project-phases"
          title={t("projects.phases.title")}
          hint={t("projects.phases.subtitle")}
          day={day}
          onShowAll={() => setDay(null)}
        />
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
