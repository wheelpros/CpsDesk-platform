import type { PhaseTeamOptions, StaffPhase, StaffProject } from "@cpsdesk/contracts";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { PublishStep } from "@/features/work-form/publish-step";
import { FinishButtons, KeepButton } from "@/features/work-form/save-buttons";
import { workProblem } from "@/features/work-form/work-problem";
import { buttonVariants } from "@/shared/ui/button";
import { SteppedForm } from "@/shared/ui/form-steps/stepped-form";
import { DeletePhaseDialog } from "../dialogs/delete-phase-dialog";
import { VisibilityBadge } from "../project-labels";
import { PHASE_STEPS, type PhaseStep } from "./model/phase-steps";
import { DetailsStep } from "./steps/details/details-step";
import { TeamStep } from "./steps/team/team-step";
import { usePhaseForm } from "./use-phase-form";

interface PhaseFormProps {
  project: StaffProject;
  people: PhaseTeamOptions["people"];
  phase?: StaffPhase;
  step: PhaseStep;
  onStep: (step: PhaseStep) => void;
}

/** Add or edit a phase in three steps: what the client sees, the team's part, then publishing. */
export function PhaseForm({ project, people, phase, step, onStep }: PhaseFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const { form, cover, onCover, files, onFiles, ...work } = usePhaseForm({
    projectId: project.id,
    phase,
    step,
    onStep,
  });
  const title = form.watch("title");
  const canAsk = phase ? phase.can.askApproval : project.can.askNewPhaseApproval;

  return (
    <FormProvider {...form}>
      <SteppedForm
        label={t("projects.phaseForm.steps.label")}
        steps={PHASE_STEPS.map((id) => ({
          id,
          title: t(`projects.phaseForm.steps.${id}.title`),
          caption: t(`projects.phaseForm.steps.${id}.audience`),
        }))}
        step={step}
        failed={work.failed}
        onStep={work.goTo}
        onSubmit={work.keep}
        cancel={<CancelLink projectId={project.id} phaseId={phase?.id} />}
        aside={
          <KeepButton
            isPublished={work.before !== "draft"}
            isAsking={work.isAsking}
            pending={work.pending}
          />
        }
        finish={
          <FinishButtons
            before={work.before}
            after={work.after}
            isAsking={work.isAsking}
            canPublish
            labels={{
              publish: t("projects.phaseForm.publish"),
              schedule: t("projects.phaseForm.schedule"),
            }}
            onSave={work.saveAs}
            pending={work.pending}
          />
        }
        problem={workProblem(work.error, t)}
        unsaved={work.unsaved.isUnsaved}
      >
        <div hidden={step !== "details"}>
          <DetailsStep
            phase={phase}
            cover={cover}
            onCover={onCover}
            files={files}
            onFiles={onFiles}
            disabled={work.pending}
          />
        </div>
        <div hidden={step !== "team"}>
          <TeamStep
            people={people}
            phase={phase}
            files={files}
            onFiles={onFiles}
            disabled={work.pending}
          />
        </div>
        <div hidden={step !== "publish"}>
          <PublishStep
            copy="projects.phaseForm.steps.publish"
            badge={<VisibilityBadge visibility={phase?.visibility ?? "draft"} />}
            askClientId={canAsk ? project.client.id : null}
            approval={phase?.approval ?? null}
            standing={work.before}
            onDelete={
              phase?.can.delete
                ? { label: t("projects.phases.delete"), open: () => setDeleting(true) }
                : undefined
            }
          />
        </div>
      </SteppedForm>
      {phase && (
        <DeletePhaseDialog
          projectId={project.id}
          phase={{ id: phase.id, title: title || phase.title }}
          open={deleting}
          onOpenChange={setDeleting}
          onDeleted={() => {
            work.unsaved.release();
            void navigate({ to: "/projects/$id", params: { id: project.id } });
          }}
        />
      )}
    </FormProvider>
  );
}

/** Back to the phase, or to the project when the phase isn't saved yet. */
function CancelLink({ projectId, phaseId }: { projectId: string; phaseId?: string }) {
  const { t } = useTranslation();
  const className = buttonVariants({ variant: "ghost" });
  return phaseId ? (
    <Link
      to="/projects/$id/phases/$phaseId"
      params={{ id: projectId, phaseId }}
      className={className}
    >
      {t("shared.cancel")}
    </Link>
  ) : (
    <Link to="/projects/$id" params={{ id: projectId }} className={className}>
      {t("shared.cancel")}
    </Link>
  );
}
