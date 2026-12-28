import {
  PHASE_FILE_KINDS,
  phaseInputState,
  type PhaseFileKind,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { richTextLength } from "@/features/work-form/model/rules";
import { holdsFiles, type FileChanges } from "@/shared/ui/files/files-field";
import type { ImageChange } from "@/shared/ui/image-picker";
import { savedPhaseFiles } from "./phase-files";

interface PhaseInputValues {
  description: string;
  link: string | null;
  cover: ImageChange;
  files: Record<PhaseFileKind, FileChanges>;
}

/** Which of a phase's inputs hold something, with what the form changed so far. */
export function phaseInputsNow(values: PhaseInputValues, phase?: StaffPhase) {
  const { description, link, cover, files } = values;
  const saved = savedPhaseFiles(phase);
  return phaseInputState({
    hasDescription: richTextLength(description) > 0,
    hasLink: Boolean(link?.trim()),
    hasCover: cover ? "file" in cover : Boolean(phase?.cover),
    fileKinds: PHASE_FILE_KINDS.filter((kind) => holdsFiles(saved[kind], files[kind])),
  });
}
