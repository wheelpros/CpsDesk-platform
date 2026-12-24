import { zodResolver } from "@hookform/resolvers/zod";
import type { PhaseFileKind, StaffPhase } from "@cpsdesk/contracts";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { hasFileChanges, noFileChanges, type FileChanges } from "@/shared/ui/files/files-field";
import { useStepNavigation } from "@/shared/ui/form-steps/use-step-navigation";
import { useUnsavedWork } from "@/shared/ui/use-unsaved-work";
import type { ImageChange } from "@/shared/ui/image-picker";
import {
  emptyPhase,
  phaseForm,
  phaseValuesOf,
  type PhaseFormValues,
} from "./model/phase-form-schema";
import { PHASE_STEP_FIELDS, PHASE_STEPS, type PhaseStep } from "./model/phase-steps";
import type { SaveIntent } from "./model/phase-schedule";
import { useSavePhase } from "./use-save-phase";

interface PhaseFormOptions {
  projectId: string;
  phase?: StaffPhase;
  step: PhaseStep;
  onStep: (step: PhaseStep) => void;
}

/** One draft and one set of pending uploads survive every step change. */
export function usePhaseForm({ projectId, phase, step, onStep }: PhaseFormOptions) {
  const [cover, setCover] = useState<ImageChange>(null);
  const [files, setFiles] = useState<Record<PhaseFileKind, FileChanges>>({
    team: noFileChanges(),
    client: noFileChanges(),
    gallery: noFileChanges(),
    client_images: noFileChanges(),
  });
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
  const unsaved = useUnsavedWork(form.formState.isDirty || cover !== null || hasFileChanges(files));
  const save = useSavePhase({ projectId, phase, cover, files, onSaved: unsaved.release });
  const published = Boolean(phase && phase.visibility !== "draft");
  const setFilesOf = (kind: PhaseFileKind) => (changes: FileChanges) =>
    setFiles((current) => ({ ...current, [kind]: changes }));

  const saveAs = (intent: SaveIntent) =>
    form.handleSubmit((values) => save.mutate({ values, intent }), openFirstFailed);
  /** Enter in a field keeps the phase as it stands: it never publishes a draft. */
  const keeps: SaveIntent = published ? "publish" : "draft";

  return {
    form,
    failed,
    goTo,
    published,
    attachments: { cover, onCover: setCover, files, onFiles: setFilesOf },
    unsaved,
    pending: save.isPending,
    error: save.error,
    submit: saveAs(keeps),
    saveAs: (intent: SaveIntent) => void saveAs(intent)(),
  };
}
