import { Link } from "@tanstack/react-router";
import type { StaffProject } from "@cpsdesk/contracts";
import { Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Card, CardAction, CardHeader, CardTitle } from "@/shared/ui/card";
import { DeleteProjectDialog } from "../dialogs/delete-project-dialog";
import { StatusPill, Timeline } from "../project-labels";

/** What the project is, for whom, when, and who leads it. */
export function ProjectDetailsCard({ project }: { project: StaffProject }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  return (
    <Card aria-labelledby="project-details" className="mb-5.5">
      <CardHeader>
        <CardTitle id="project-details">{t("projects.details.title")}</CardTitle>
        <CardAction>
          {project.can.edit && (
            <Link
              to="/projects/$id/edit"
              params={{ id: project.id }}
              className={buttonVariants({ variant: "soft", size: "sm" })}
            >
              <Pencil aria-hidden />
              {t("projects.details.edit")}
            </Link>
          )}
          {project.can.delete && (
            <Button variant="ghost" size="sm" onClick={() => setDeleting(true)}>
              <Trash2 aria-hidden />
              {t("projects.delete")}
            </Button>
          )}
        </CardAction>
      </CardHeader>
      <div className="grid gap-5 px-4 py-5 tablet:grid-cols-[minmax(0,1fr)_16rem] tablet:px-6">
        <div className="grid content-start gap-3">
          <h3 className="text-lg font-extrabold">
            <bdi>{project.title}</bdi>
          </h3>
          {project.description && (
            <p className="whitespace-pre-line text-ink-muted">
              <bdi>{project.description}</bdi>
            </p>
          )}
          <dl className="mt-2 grid gap-x-6 gap-y-3 text-[13px] tablet:grid-cols-2">
            <Detail label={t("projects.columns.client")}>
              <bdi>{project.client.name}</bdi>
            </Detail>
            <Detail label={t("projects.columns.timeline")}>
              <Timeline start={project.startDate} end={project.endDate} />
            </Detail>
            <Detail label={t("projects.details.lead")}>
              {project.manager ? <bdi>{project.manager.name}</bdi> : t("projects.details.noLead")}
            </Detail>
            <Detail label={t("projects.columns.status")}>
              <StatusPill status={project.status} />
            </Detail>
          </dl>
        </div>
        {project.imageUrl && (
          <img
            src={project.imageUrl}
            alt=""
            className="aspect-video w-full rounded-control object-cover"
          />
        )}
      </div>
      <DeleteProjectDialog
        project={project}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => void navigate({ to: "/projects" })}
      />
    </Card>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  );
}
