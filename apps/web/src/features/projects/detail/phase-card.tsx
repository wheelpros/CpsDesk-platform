import { Link } from "@tanstack/react-router";
import type { StaffPhaseCard } from "@cpsdesk/contracts";
import { ImageIcon, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/dates";
import { Button, buttonVariants } from "@/shared/ui/button";
import { DeletePhaseDialog } from "../delete-phase-dialog";
import { DoneBadge, VisibilityTag } from "../project-labels";

interface PhaseCardProps {
  phase: StaffPhaseCard;
  projectId: string;
  clientName: string;
}

/** A phase in the grid. The whole card opens it; Edit and Delete sit above that link. */
export function PhaseCard({ phase, projectId, clientName }: PhaseCardProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const [deleting, setDeleting] = useState(false);
  return (
    <article className="relative grid h-full overflow-hidden rounded-xl border border-line bg-surface">
      <div className="relative aspect-video bg-field">
        {phase.coverUrl ? (
          <img src={phase.coverUrl} alt="" className="size-full object-cover" />
        ) : (
          <ImageIcon className="absolute inset-0 m-auto size-8 text-ink-faint" aria-hidden />
        )}
        <span className="absolute start-2.5 top-2.5">
          <DoneBadge done={phase.isComplete} />
        </span>
      </div>
      <div className="grid content-start gap-2 p-3.5">
        <span className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <bdi className="truncate">{clientName}</bdi>
          <VisibilityTag visibility={phase.visibility} />
        </span>
        <h3 className="text-[15px] font-bold">
          <Link
            to="/projects/$id/phases/$phaseId"
            params={{ id: projectId, phaseId: phase.id }}
            className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
          >
            <bdi>{phase.title}</bdi>
          </Link>
        </h3>
        <span className="text-xs text-ink-muted tabular-nums">
          {phase.date
            ? `${formatDate(phase.date)}${phase.time ? ` · ${phase.time}` : ""}`
            : t("projects.phases.noDate")}
        </span>
        {phase.canEdit && (
          <span className="relative z-10 mt-1 flex gap-1.5">
            <Link
              to="/projects/$id/phases/$phaseId/edit"
              params={{ id: projectId, phaseId: phase.id }}
              className={buttonVariants({ variant: "soft", size: "sm" })}
              aria-label={t("projects.phases.editNamed", { name: phase.title })}
            >
              <Pencil aria-hidden />
              {t("projects.edit")}
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleting(true)}
              aria-label={t("projects.phases.deleteNamed", { name: phase.title })}
            >
              <Trash2 aria-hidden />
              {t("projects.delete")}
            </Button>
          </span>
        )}
      </div>
      <DeletePhaseDialog
        projectId={projectId}
        phase={phase}
        open={deleting}
        onOpenChange={setDeleting}
      />
    </article>
  );
}
