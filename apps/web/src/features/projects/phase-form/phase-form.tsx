import { useNavigate } from "@tanstack/react-router";
import type { PhaseTeamOptions, StaffPhase, StaffProject } from "@cpsdesk/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { FormAlert } from "@/shared/ui/form-alert";
import { StepBar } from "@/shared/ui/form-steps/step-bar";
import { LeaveDialog } from "@/shared/ui/leave-dialog";
import { DeletePhaseDialog } from "../dialogs/delete-phase-dialog";
import { PhaseFormActions } from "./phase-form-actions";
import { PHASE_STEPS, type PhaseStep } from "./model/phase-steps";
import { publishLabelOf, visibilityAfterSave } from "./model/phase-schedule";
import { DetailsStep } from "./steps/details/details-step";
import { PublishStep } from "./steps/publish/publish-step";
import { TeamStep } from "./steps/team/team-step";
import { usePhaseForm } from "./use-phase-form";

interface PhaseFormProps {
  project: StaffProject;
  people: PhaseTeamOptions["people"];
  phase?: StaffPhase;
  step: PhaseStep;
  onStep: (step: PhaseStep) => void;
}

/**
 * Add or edit a phase in three steps on one form: what the client sees, the
 * team's part, then publishing. Every step can be saved from; a failed field
 * marks its step and opens it.
 */
export function PhaseForm({ project, people, phase, step, onStep }: PhaseFormProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const today = useAgencyToday();
  const [deleting, setDeleting] = useState(false);
  const { form, failed, goTo, published, attachments, unsaved, pending, error, submit, saveAs } =
    usePhaseForm({ projectId: project.id, phase, step, onStep });
  const [date, title] = form.watch(["date", "title"]);
  const publishLabel = t(
    publishLabelOf(phase?.visibility === "published", visibilityAfterSave(date, "publish", today)),
  );
  const projectPage = () => navigate({ to: "/projects/$id", params: { id: project.id } });
  const cancel = () =>
    phase
      ? navigate({
          to: "/projects/$id/phases/$phaseId",
          params: { id: project.id, phaseId: phase.id },
        })
      : projectPage();

  return (
    <form noValidate onSubmit={submit} className="grid gap-5 pb-24 tablet:pb-0">
      <StepBar
        label={t("projects.phaseForm.steps.label")}
        steps={PHASE_STEPS.map((id) => ({
          id,
          title: t(`projects.phaseForm.steps.${id}.title`),
          caption: t(`projects.phaseForm.steps.${id}.audience`),
        }))}
        current={step}
        failed={failed}
        needsFixLabel={t("projects.phaseForm.steps.needsFix")}
        onStep={goTo}
      />
      {failed.length > 0 && (
        <FormAlert>
          {t("projects.phaseForm.fixSteps", {
            steps: formatList(
              failed.map((s) => t(`projects.phaseForm.steps.${s}.title`)),
              i18n.language,
            ),
          })}
        </FormAlert>
      )}

      <div hidden={step !== "details"}>
        <DetailsStep form={form} phase={phase} {...attachments} disabled={pending} />
      </div>
      <div hidden={step !== "team"}>
        <TeamStep
          form={form}
          people={people}
          phase={phase}
          files={attachments.files}
          onFiles={attachments.onFiles}
          disabled={pending}
        />
      </div>
      <div hidden={step !== "publish"}>
        <PublishStep
          form={form}
          clientId={project.client.id}
          phase={phase}
          canAsk={phase ? phase.can.askApproval : project.can.askNewPhaseApproval}
          onDelete={() => setDeleting(true)}
        />
      </div>

      {error && (
        <FormAlert>
          {error instanceof ApiRequestError && error.status === 409
            ? t("projects.phaseForm.stale")
            : errorMessage(error, t, { 403: "errors.noAccess" })}
        </FormAlert>
      )}

      <PhaseFormActions
        step={step}
        onStep={goTo}
        onCancel={() => void cancel()}
        published={published}
        publishLabel={publishLabel}
        onSave={saveAs}
        pending={pending}
      />

      {phase && (
        <DeletePhaseDialog
          projectId={project.id}
          phase={{ id: phase.id, title: title || phase.title }}
          open={deleting}
          onOpenChange={setDeleting}
          onDeleted={() => {
            unsaved.release();
            void projectPage();
          }}
        />
      )}
      <LeaveDialog when={unsaved.isUnsaved} />
    </form>
  );
}
