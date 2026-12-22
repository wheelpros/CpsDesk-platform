import { Link } from "@tanstack/react-router";
import type { StaffPhaseCard } from "@cpsdesk/contracts";
import { EllipsisVertical, ImageIcon, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFormatDate } from "@/shared/lib/time/dates";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { ApprovalBadge } from "@/features/approvals/approval-badge";
import { DeletePhaseDialog } from "../dialogs/delete-phase-dialog";
import { DoneBadge, VisibilityTag } from "../project-labels";

interface PhaseCardProps {
  phase: StaffPhaseCard;
  projectId: string;
  clientName: string;
}

/** A phase in the grid. The whole card opens it; the actions menu sits above that link. */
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
        {phase.canEdit && (
          <span className="absolute end-2.5 top-2.5 z-10">
            <PhaseMenu phase={phase} projectId={projectId} onDelete={() => setDeleting(true)} />
          </span>
        )}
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
        {phase.approval && (
          <span>
            <ApprovalBadge approval={phase.approval} size="sm" />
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

interface PhaseMenuProps {
  phase: StaffPhaseCard;
  projectId: string;
  onDelete: () => void;
}

/** Edit and Delete behind three dots on the cover, so the card stays quiet until needed. */
function PhaseMenu({ phase, projectId, onDelete }: PhaseMenuProps) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          size="icon-sm"
          className="size-9 border-transparent bg-surface shadow-card outline-none focus-visible:ring-3 focus-visible:ring-brand/40"
          aria-label={t("projects.actionsFor", { name: phase.title })}
        >
          <EllipsisVertical aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem asChild>
          <Link
            to="/projects/$id/phases/$phaseId/edit"
            params={{ id: projectId, phaseId: phase.id }}
          >
            <Pencil aria-hidden />
            {t("projects.phasePage.edit")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem variant="danger" onSelect={onDelete}>
          <Trash2 aria-hidden />
          {t("projects.phases.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
