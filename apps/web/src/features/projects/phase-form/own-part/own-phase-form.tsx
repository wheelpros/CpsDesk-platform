import {
  ASSIGNMENT_STATUSES,
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  PHASE_LINK_MAX_LENGTH,
  type PhaseInput,
  type PhaseTeammate,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { useSignedInUser } from "@/features/auth/use-session";
import { LinkField } from "@/features/work-form/fields/link-field";
import { RichTextField } from "@/features/work-form/fields/rich-text-field";
import { OwnPartForm } from "@/features/work-form/own-part/own-part-form";
import type { OwnPartValues } from "@/features/work-form/own-part/own-part-schema";
import { partNotice } from "@/features/work-form/own-part/notice/part-notice";
import { ImagePicker } from "@/shared/ui/image-picker";
import { LoadFailure } from "@/shared/ui/load-failure";
import { CancelLink } from "../cancel-link";
import { coverChanges, coverOf } from "./cover-files";
import { OwnPhaseFiles } from "./own-phase-files";
import { useOwnPhase } from "./use-own-phase";

/** Edit phase for someone on its team: what they were given to fill in, and nothing else of the phase. */
export function OwnPhaseForm({ phase }: { phase: StaffPhase }) {
  const me = useSignedInUser();
  const part = phase.teammates.find((person) => person.id === me.id);
  return part ? <OwnPart phase={phase} part={part} /> : <LoadFailure status={403} />;
}

function OwnPart({ phase, part }: { phase: StaffPhase; part: PhaseTeammate }) {
  const { t } = useTranslation();
  const { files, onFiles, isGiven, missing, ...work } = useOwnPhase(phase, part);
  const nameOf = (input: PhaseInput) => t(`workInputs.phase.${input}`);
  return (
    <OwnPartForm
      work={work}
      part={part}
      statuses={ASSIGNMENT_STATUSES}
      missing={missing.map(nameOf)}
      assignmentNote={part.assignmentNote}
      notice={partNotice({
        kind: "phase",
        inputs: part.inputs,
        lock: phase.inputLock,
        isReopened: phase.approval === "changes_requested",
      })}
      cancel={<CancelLink projectId={phase.projectId} phaseId={phase.id} />}
    >
      {isGiven("description") && (
        <RichTextField<OwnPartValues>
          name="text"
          label={nameOf("description")}
          maxText={PHASE_DESCRIPTION_TEXT_MAX_LENGTH}
        />
      )}
      {isGiven("link") && <LinkField maxLength={PHASE_LINK_MAX_LENGTH} />}
      {isGiven("cover") && (
        <ImagePicker
          label={nameOf("cover")}
          currentUrl={phase.cover?.url ?? null}
          change={coverOf(files.cover)}
          onChange={(cover) => onFiles("cover")(coverChanges(cover))}
          disabled={work.pending}
          frameClassName="aspect-auto h-44"
        />
      )}
      <OwnPhaseFiles
        phase={phase}
        given={part.inputs.filter(isGiven)}
        files={files}
        onFiles={onFiles}
        disabled={work.pending}
      />
    </OwnPartForm>
  );
}
