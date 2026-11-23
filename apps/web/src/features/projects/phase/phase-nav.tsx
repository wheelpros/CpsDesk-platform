import { Link } from "@tanstack/react-router";
import type { StaffPhase } from "@cpsdesk/contracts";
import { ChevronLeft, ChevronRight, EllipsisVertical, Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button, buttonVariants } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

type StepTarget = {
  to: "/projects/$id/phases/$phaseId";
  params: { id: string; phaseId: string };
} | null;

const stepTo = (phase: StaffPhase, phaseId: string | null): StepTarget =>
  phaseId
    ? { to: "/projects/$id/phases/$phaseId", params: { id: phase.projectId, phaseId } }
    : null;

/** "‹ 2 of 5 ›" through the phases the viewer can see. 44px targets on a phone. */
export function PhaseStepper({ phase, large }: { phase: StaffPhase; large?: boolean }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("projects.phasePage.position")} className="flex items-center gap-1.5">
      <StepLink
        target={stepTo(phase, phase.position.previousId)}
        label={t("projects.phasePage.previous")}
        large={large}
      >
        <ChevronLeft className="rtl:rotate-180" aria-hidden />
      </StepLink>
      <span className="px-1 text-[13px] text-ink-muted tabular-nums">
        {t("projects.phasePage.of", { index: phase.position.index, total: phase.position.total })}
      </span>
      <StepLink
        target={stepTo(phase, phase.position.nextId)}
        label={t("projects.phasePage.next")}
        large={large}
      >
        <ChevronRight className="rtl:rotate-180" aria-hidden />
      </StepLink>
    </nav>
  );
}

export function EditPhaseLink({ phase, className }: { phase: StaffPhase; className?: string }) {
  const { t } = useTranslation();
  return (
    <Link
      to="/projects/$id/phases/$phaseId/edit"
      params={{ id: phase.projectId, phaseId: phase.id }}
      className={buttonVariants({ className })}
    >
      <Pencil aria-hidden />
      {t("projects.phasePage.edit")}
    </Link>
  );
}

interface PhaseMenuProps {
  phase: StaffPhase;
  onDelete: () => void;
  /** Edit is in the menu where there's no room for its own button. */
  withEdit: boolean;
}

/** Rarer actions behind ⋯: Delete always, Edit too on a phone. */
export function PhaseMenu({ phase, onDelete, withEdit }: PhaseMenuProps) {
  const { t } = useTranslation();
  if (!phase.can.delete && !(withEdit && phase.can.edit)) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          size="icon"
          className="size-11 outline-none focus-visible:ring-3 focus-visible:ring-brand/40"
          aria-label={t("projects.actionsFor", { name: phase.title })}
        >
          <EllipsisVertical aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {withEdit && phase.can.edit && (
          <DropdownMenuItem asChild>
            <Link
              to="/projects/$id/phases/$phaseId/edit"
              params={{ id: phase.projectId, phaseId: phase.id }}
            >
              <Pencil aria-hidden />
              {t("projects.phasePage.edit")}
            </Link>
          </DropdownMenuItem>
        )}
        {phase.can.delete && (
          <DropdownMenuItem variant="danger" onSelect={onDelete}>
            <Trash2 aria-hidden />
            {t("projects.phases.delete")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * On a phone, moving between phases and editing sit at the bottom, within
 * thumb reach, above the device's home indicator.
 */
export function PhoneActionBar({ phase }: { phase: StaffPhase }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-line bg-surface px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-dialog">
      <PhaseStepper phase={phase} large />
      {phase.can.edit && <EditPhaseLink phase={phase} className="h-11" />}
    </div>
  );
}

function StepLink({
  target,
  label,
  large,
  children,
}: {
  target: StepTarget;
  label: string;
  large?: boolean;
  children: ReactNode;
}) {
  const size = cn(large ? "size-11" : "size-9");
  if (!target) {
    return (
      <span
        aria-disabled
        aria-label={label}
        className={buttonVariants({
          variant: "secondary",
          size: "icon",
          className: cn(size, "opacity-50"),
        })}
      >
        {children}
      </span>
    );
  }
  return (
    <Link
      {...target}
      aria-label={label}
      title={label}
      className={buttonVariants({ variant: "secondary", size: "icon", className: size })}
    >
      {children}
    </Link>
  );
}
