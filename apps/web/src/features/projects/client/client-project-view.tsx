import type { ClientProject } from "@cpsdesk/contracts";
import { CalendarCheck, CalendarDays, Gauge } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AskManagerButton } from "@/features/messages/ask-manager/ask-manager-button";
import { cn } from "@/shared/lib/cn";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Card } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";
import { StatusPill, Timeline } from "../project-labels";
import { StatTiles } from "@/shared/ui/stat-tiles";
import { ClientUpdates } from "./client-updates";

/** A client's own project, as the original user-project-details.html. */
export function ClientProjectView({ project }: { project: ClientProject }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  return (
    <section>
      <PageHeader
        title={project.title}
        description={<StatusPill status={project.status} />}
        back={{ to: "/projects", label: t("projects.backToList") }}
        actions={
          <AskManagerButton
            link={{ type: "project", id: project.id, projectId: null, title: project.title }}
          />
        }
      />
      <StatTiles
        label={t("projects.clientView.tiles")}
        tiles={[
          {
            label: t("projects.form.start"),
            value: formatDate(project.startDate),
            icon: CalendarDays,
          },
          {
            label: t("projects.form.end"),
            value: formatDate(project.endDate),
            icon: CalendarCheck,
          },
          {
            label: t("projects.clientView.progress"),
            value: <ProgressBar value={project.progress} />,
            icon: Gauge,
          },
        ]}
      />
      <Card aria-labelledby="client-project" className="mb-5.5">
        <div
          className={cn(
            "grid gap-5 px-4 py-5 tablet:px-6",
            project.imageUrl && "tablet:grid-cols-[16rem_minmax(0,1fr)]",
          )}
        >
          {project.imageUrl && (
            <img
              src={project.imageUrl}
              alt=""
              className="aspect-video w-full rounded-control object-cover"
            />
          )}
          <div className="grid content-start gap-3">
            <h2 id="client-project" className="text-lg font-extrabold">
              <bdi>{project.title}</bdi>
            </h2>
            {project.description && (
              <p className="whitespace-pre-line text-ink-muted">
                <bdi>{project.description}</bdi>
              </p>
            )}
            <dl className="grid gap-3 text-[13px] tablet:grid-cols-2">
              <div className="grid gap-1">
                <dt className="text-xs text-ink-muted">{t("projects.columns.timeline")}</dt>
                <dd className="font-bold">
                  <Timeline start={project.startDate} end={project.endDate} />
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-xs text-ink-muted">{t("projects.columns.status")}</dt>
                <dd>
                  <StatusPill status={project.status} />
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </Card>
      <ClientUpdates project={project} />
    </section>
  );
}

function ProgressBar({ value }: { value: number }) {
  const { t } = useTranslation();
  return (
    <span className="grid gap-1">
      <span className="tabular-nums">{t("projects.clientView.percent", { value })}</span>
      <span
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t("projects.clientView.progress")}
        className="block h-1.5 w-full overflow-hidden rounded-full bg-field-line"
      >
        <span className="block h-full rounded-full bg-brand" style={{ inlineSize: `${value}%` }} />
      </span>
    </span>
  );
}
