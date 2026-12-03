import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import type { PhaseFileKind, PhaseTeamOptions, StaffPhase, StaffProject } from "@cpsdesk/contracts";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useAgencyToday } from "@/shared/agency/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { errorMessage } from "@/shared/lib/error-message";
import { formatList } from "@/shared/lib/lists";
import { noFileChanges, type FileChanges } from "@/shared/ui/files/files-field";
import { FormAlert } from "@/shared/ui/form-alert";
import { StepBar } from "@/shared/ui/form-steps/step-bar";
import { useStepNavigation } from "@/shared/ui/form-steps/use-step-navigation";
import type { ImageChange } from "@/shared/ui/image-picker";
import { DeletePhaseDialog } from "../dialogs/delete-phase-dialog";
import { PhaseFormActions } from "./phase-form-actions";
import {
  emptyPhase,
  phaseForm,
  phaseValuesOf,
  type PhaseFormValues,
} from "./model/phase-form-schema";
import { PHASE_STEP_FIELDS, PHASE_STEPS, type PhaseStep } from "./model/phase-steps";
import { publishLabelOf, visibilityAfterSave, type SaveIntent } from "./model/phase-schedule";
import { DetailsStep } from "./steps/details/details-step";
import { PublishStep } from "./steps/publish/publish-step";
import { TeamStep } from "./steps/team/team-step";
import { useSavePhase } from "./use-save-phase";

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
  const [cover, setCover] = useState<ImageChange>(null);
  const [files, setFiles] = useState<Record<PhaseFileKind, FileChanges>>({
    team: noFileChanges(),
    client: noFileChanges(),
    gallery: noFileChanges(),
    client_images: noFileChanges(),
  });
  const [deleting, setDeleting] = useState(false);
  const form = useForm<PhaseFormValues>({
    resolver: zodResolver(phaseForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: phase ? phaseValuesOf(phase) : emptyPhase(),
  });
  const { failed, goTo, openFirstFailed } = useStepNavigation({
    form,
    steps: PHASE_STEPS,
    fieldsOf: PHASE_STEP_FIELDS,
    step,
    onStep,
  });
  const save = useSavePhase({ projectId: project.id, phase, cover, files });
  const [date, title] = form.watch(["date", "title"]);
  const published = Boolean(phase && phase.visibility !== "draft");
  const publishLabel = t(
    publishLabelOf(phase?.visibility === "published", visibilityAfterSave(date, "publish", today)),
  );
  const setFilesOf = (kind: PhaseFileKind) => (changes: FileChanges) =>
    setFiles((current) => ({ ...current, [kind]: changes }));

  const projectPage = () => navigate({ to: "/projects/$id", params: { id: project.id } });
  const cancel = () =>
    phase
      ? navigate({
          to: "/projects/$id/phases/$phaseId",
          params: { id: project.id, phaseId: phase.id },
        })
      : projectPage();

  const saveAs = (intent: SaveIntent) =>
    form.handleSubmit((values) => save.mutate({ values, intent }), openFirstFailed);
  /** Enter in a field keeps the phase as it stands: it never publishes a draft. */
  const keeps: SaveIntent = published ? "publish" : "draft";

  return (
    <form noValidate onSubmit={saveAs(keeps)} className="grid gap-5 pb-24 tablet:pb-0">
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
        <DetailsStep
          form={form}
          phase={phase}
          cover={cover}
          onCover={setCover}
          files={files}
          onFiles={setFilesOf}
          disabled={save.isPending}
        />
      </div>
      <div hidden={step !== "team"}>
        <TeamStep
          form={form}
          people={people}
          phase={phase}
          files={files}
          onFiles={setFilesOf}
          disabled={save.isPending}
        />
      </div>
      <div hidden={step !== "publish"}>
        <PublishStep form={form} phase={phase} onDelete={() => setDeleting(true)} />
      </div>

      {save.isError && (
        <FormAlert>
          {save.error instanceof ApiRequestError && save.error.status === 409
            ? t("projects.phaseForm.stale")
            : errorMessage(save.error, t, { 403: "errors.noAccess" })}
        </FormAlert>
      )}

      <PhaseFormActions
        step={step}
        onStep={goTo}
        onCancel={() => void cancel()}
        published={published}
        publishLabel={publishLabel}
        onSave={(intent) => void saveAs(intent)()}
        pending={save.isPending}
      />

      {phase && (
        <DeletePhaseDialog
          projectId={project.id}
          phase={{ id: phase.id, title: title || phase.title }}
          open={deleting}
          onOpenChange={setDeleting}
          onDeleted={() => void projectPage()}
        />
      )}
    </form>
  );
}
