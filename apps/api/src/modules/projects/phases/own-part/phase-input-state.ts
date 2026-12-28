import { phaseInputState, type PhaseFileKind } from "@cpsdesk/contracts";
import type { FilePurpose } from "@cpsdesk/db";
import { PHASE_FILE_KINDS } from "../../files/project-file-purposes";

const KINDS = Object.keys(PHASE_FILE_KINDS) as PhaseFileKind[];

/** Which of a phase's inputs hold something, from its words and its stored files. */
export const phaseInputsWithFiles = (phase: {
  hasDescription: boolean;
  hasLink: boolean;
  filePurposes: readonly FilePurpose[];
}) =>
  phaseInputState({
    hasDescription: phase.hasDescription,
    hasLink: phase.hasLink,
    hasCover: phase.filePurposes.includes("phase_cover"),
    fileKinds: KINDS.filter((kind) => phase.filePurposes.includes(PHASE_FILE_KINDS[kind])),
  });
