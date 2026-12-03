import { useNavigate } from "@tanstack/react-router";
import type { StaffPhase } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";
import { Lightbox, PictureButton } from "@/shared/ui/lightbox";
import { PageHeader } from "@/shared/ui/page-header";
import { DeletePhaseDialog } from "../dialogs/delete-phase-dialog";
import { PhaseContent } from "./phase-content";
import { EditPhaseLink, PhaseMenu, PhaseStepper, PhoneActionBar } from "./phase-nav";
import { PhaseTeamPart } from "./phase-team-part";

/**
 * A phase for staff, laid out like a content post: one column with what the
 * client sees first, then the part only the team sees. On a phone, moving
 * between phases and editing sit in a bar at the bottom.
 */
export function StaffPhaseView({ phase }: { phase: StaffPhase }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const [deleting, setDeleting] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const menu = <PhaseMenu phase={phase} onDelete={() => setDeleting(true)} withEdit={isPhone} />;

  return (
    <section className={cn(isPhone && "pb-24")}>
      <PageHeader
        title={phase.title}
        description={<bdi>{phase.clientName}</bdi>}
        back={{
          to: "/projects/$id",
          params: { id: phase.projectId },
          label: t("projects.backToProject"),
        }}
        className={cn(isPhone && "mb-4 flex-nowrap")}
        actions={
          isPhone ? (
            menu
          ) : (
            <>
              <PhaseStepper phase={phase} />
              {phase.can.edit && <EditPhaseLink phase={phase} />}
              {menu}
            </>
          )
        }
      />
      <Card className="mx-auto max-w-3xl">
        {phase.cover && (
          <PictureButton
            picture={phase.cover}
            onOpen={() => setCoverOpen(true)}
            className="aspect-[21/9] rounded-none"
          />
        )}
        <div className="grid gap-5 px-4 py-5 tablet:px-6">
          <PhaseContent phase={phase} />
          <PhaseTeamPart phase={phase} />
        </div>
      </Card>
      {isPhone && <PhoneActionBar phase={phase} />}
      {phase.cover && (
        <Lightbox picture={coverOpen ? phase.cover : null} onClose={() => setCoverOpen(false)} />
      )}
      <DeletePhaseDialog
        projectId={phase.projectId}
        phase={phase}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => void navigate({ to: "/projects/$id", params: { id: phase.projectId } })}
      />
    </section>
  );
}
