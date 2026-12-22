import { useQuery } from "@tanstack/react-query";
import type { ClientPhaseCard, ClientProject } from "@cpsdesk/contracts";
import { ImageIcon, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { ListPager } from "@/shared/ui/list-pager";
import { Skeleton } from "@/shared/ui/skeleton";
import { monthOfDate } from "@/shared/calendar/calendar-grid";
import { LoadFailure } from "@/shared/ui/load-failure";
import { LoadingRows } from "@/shared/ui/loading-rows";
import { ApprovalBadge } from "@/features/approvals/approval-badge";
import { DoneBadge } from "../project-labels";
import { PhaseCalendarCard } from "../phase-calendar-card";
import { PhaseListHeader } from "../phase-list-header";
import { clientPhasePageQuery, phaseQuery } from "../projects-queries";
import { ClientPhaseDetail } from "./client-phase-detail";

/**
 * The phases the client can see, live or waiting for them: on the calendar and
 * as update cards, one opening at a time below the cards.
 */
export function ClientUpdates({ project }: { project: ClientProject }) {
  const { t } = useTranslation();
  const [month, setMonth] = useState(() => monthOfDate(project.startDate));
  const [day, setDay] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setPage(1), [day]);
  const phases = useQuery(clientPhasePageQuery(project.id, { page, day, month }));

  return (
    <>
      <PhaseCalendarCard
        id="client-calendar"
        hint={t("projects.clientView.calendarHint")}
        project={project}
        month={month}
        onMonth={setMonth}
        entries={(phases.data?.calendar ?? []).map((phase) => ({
          id: phase.id,
          title: phase.title,
          date: phase.date,
          done: phase.isComplete,
        }))}
        day={day}
        onDay={setDay}
      />
      <Card aria-labelledby="client-updates">
        <PhaseListHeader
          id="client-updates"
          title={t("projects.clientView.updates")}
          hint={t("projects.clientView.updatesHint")}
          day={day}
          onShowAll={() => setDay(null)}
        />
        <div aria-busy={phases.isFetching} aria-live="polite">
          {phases.isPending && <LoadingRows />}
          {phases.isError && !phases.data && <LoadFailure error={phases.error} />}
          {phases.data?.items.length === 0 && (
            <p className="px-6 py-10 text-center text-ink-muted">
              {t(day ? "projects.phases.noneOnDay" : "projects.clientView.noUpdates")}
            </p>
          )}
          {phases.data && phases.data.items.length > 0 && (
            <ul className="grid gap-4 px-4 py-5 tablet:grid-cols-2 tablet:px-6 wide:grid-cols-3">
              {phases.data.items.map((phase) => (
                <li key={phase.id}>
                  <UpdateCard phase={phase} onOpen={() => setOpen(phase.id)} />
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
            label={t("projects.clientView.updates")}
          />
        )}
      </Card>
      {open && <OpenUpdate projectId={project.id} phaseId={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function UpdateCard({ phase, onOpen }: { phase: ClientPhaseCard; onOpen: () => void }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <article className="grid h-full overflow-hidden rounded-xl border border-line bg-surface">
      <div className="relative aspect-video bg-field">
        {phase.coverUrl ? (
          <img src={phase.coverUrl} alt="" className="size-full object-cover" />
        ) : (
          <ImageIcon className="absolute inset-0 m-auto size-8 text-ink-faint" aria-hidden />
        )}
      </div>
      <div className="grid content-start gap-2 p-3.5">
        <span className="flex items-start justify-between gap-2">
          <h3 className="text-[15px] font-bold">
            <bdi>{phase.title}</bdi>
          </h3>
          <DoneBadge done={phase.isComplete} />
        </span>
        <span className="text-xs text-ink-muted tabular-nums">
          {phase.date ? formatDate(phase.date) : t("projects.phases.noDate")}
        </span>
        {phase.approval && (
          <span>
            <ApprovalBadge approval={phase.approval} size="sm" />
          </span>
        )}
        <Button
          size="sm"
          className="mt-1 justify-self-start"
          onClick={onOpen}
          aria-label={t("projects.viewNamed", { name: phase.title })}
        >
          {t("projects.view")}
        </Button>
      </div>
    </article>
  );
}

/** The chosen update, opened under the cards and brought into view. */
function OpenUpdate({
  projectId,
  phaseId,
  onClose,
}: {
  projectId: string;
  phaseId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const phase = useQuery(phaseQuery(projectId, phaseId));
  const region = useRef<HTMLElement>(null);
  useEffect(() => {
    region.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    region.current?.focus();
  }, [phaseId]);
  return (
    <section
      ref={region}
      tabIndex={-1}
      aria-label={t("projects.clientView.openUpdate")}
      className="mt-5.5 grid gap-3 outline-none"
    >
      <Button variant="secondary" size="sm" className="justify-self-end" onClick={onClose}>
        <X aria-hidden />
        {t("shared.close")}
      </Button>
      {phase.isPending && <Skeleton className="h-64 rounded-panel" />}
      {phase.isError && <LoadFailure error={phase.error} />}
      {phase.data?.view === "client" && <ClientPhaseDetail phase={phase.data} />}
    </section>
  );
}
