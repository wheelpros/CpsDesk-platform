import { missingInputs, type PhaseInput } from "@cpsdesk/contracts";
import { projectPhases, sql, type FilePurpose } from "@cpsdesk/db";
import { phaseInputLock } from "../../project-rules";
import { phaseIsLive } from "../../project-scope";
import { phaseInputsWithFiles } from "./phase-input-state";

/** Read beside a phase, to tell whether its inputs are open and which hold something. */
export const phaseInputFacts = {
  approval: projectPhases.approval,
  isLive: phaseIsLive,
  hasDescription: sql<boolean>`coalesce("project_phases"."description", '') <> ''`,
  hasLink: sql<boolean>`"project_phases"."link" is not null`,
  filePurposes: sql<FilePurpose[]>`array(select distinct sf.purpose from stored_files sf
    where sf.phase_id = "project_phases"."id")`,
};

type PhaseInputFacts = Parameters<typeof phaseInputLock>[0] &
  Parameters<typeof phaseInputsWithFiles>[0];

/** What someone still has to add to a phase; nothing while their inputs are locked. */
export const missingPhaseInputs = (
  given: readonly PhaseInput[],
  facts: PhaseInputFacts,
): PhaseInput[] => (phaseInputLock(facts) ? [] : missingInputs(given, phaseInputsWithFiles(facts)));
