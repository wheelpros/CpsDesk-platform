import {
  PHASE_INPUTS,
  type PhaseFileKind,
  type PhaseInput,
  type StaffPhase,
} from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { inputRows } from "@/features/work-form/inputs/input-rows";
import type { WorkInputs } from "@/shared/team/inputs/work-inputs";
import type { FileChanges } from "@/shared/ui/files/files-field";
import type { ImageChange } from "@/shared/ui/image-picker";
import type { PhaseFormValues } from "./model/phase-form-schema";
import { phaseInputsNow } from "./model/phase-input-state";

interface PhaseInputsOptions {
  form: UseFormReturn<PhaseFormValues>;
  cover: ImageChange;
  files: Record<PhaseFileKind, FileChanges>;
  phase?: StaffPhase;
  people: readonly { id: string; name: string }[];
}

/** What people can be asked to fill in on this phase, and who was asked for what. */
export function usePhaseInputs({ form, cover, files, phase, people }: PhaseInputsOptions) {
  const { t } = useTranslation();
  const [description, link, teammates] = form.watch(["description", "link", "teammates"]);
  const inputs: WorkInputs<PhaseInput> = {
    all: PHASE_INPUTS,
    labelOf: (input) => t(`workInputs.phase.${input}`),
    state: phaseInputsNow({ description, link, cover, files }, phase),
  };
  const known = [...(phase?.teammates ?? []), ...people];
  return { inputs, rows: inputRows(inputs, teammates, known) };
}
