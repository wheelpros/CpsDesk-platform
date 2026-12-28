import {
  PHASE_FILE_LIMIT,
  PHASE_NOTES_MAX_LENGTH,
  PHASE_TEAMMATE_LIMIT,
  type PhaseFileKind,
  type PhaseInput,
  type PhaseTeamOptions,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { BriefFields } from "@/features/work-form/fields/brief-fields";
import { TeamMembersField } from "@/features/work-form/fields/team-members-field";
import { InputOwners } from "@/features/work-form/inputs/input-owners";
import type { InputRow } from "@/features/work-form/inputs/input-rows";
import { InputsProgress } from "@/features/work-form/inputs/inputs-progress";
import { MediaFields } from "@/features/work-form/media-fields";
import type { OwnMember } from "@/features/work-form/own-part/editor/own-member";
import { OwnMemberFields } from "@/features/work-form/own-part/editor/own-member-fields";
import { WorkStepHeading } from "@/features/work-form/work-step-heading";
import type { WorkInputs } from "@/shared/team/inputs/work-inputs";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";

interface TeamStepProps {
  people: PhaseTeamOptions["people"];
  phase?: StaffPhase;
  files: Record<PhaseFileKind, FileChanges>;
  onFiles: (kind: PhaseFileKind) => (changes: FileChanges) => void;
  inputs: WorkInputs<PhaseInput>;
  rows: readonly InputRow<PhaseInput>[];
  own: OwnMember;
  disabled: boolean;
}

/** Step two, the agency's own: who works on it and fills in what, the brief and working files. */
export function TeamStep(props: TeamStepProps) {
  const { people, phase, files, onFiles, inputs, rows, own, disabled } = props;
  const { t } = useTranslation();
  const canEditNotes = !phase || phase.can.editNotes;
  return (
    <div className="grid gap-4.5">
      <WorkStepHeading audience="team" copy="projects.phaseForm.steps.team" />
      <FormCard id="phase-people" title={t("workTeam.members")}>
        <TeamMembersField
          people={people}
          saved={phase?.teammates}
          inputs={inputs}
          limit={PHASE_TEAMMATE_LIMIT}
          pending={disabled}
          own={{
            userId: own.userId,
            fields: (
              <OwnMemberFields
                own={own}
                inputs={inputs}
                isLocked={Boolean(phase?.inputLock)}
                disabled={disabled}
              />
            ),
          }}
        />
      </FormCard>
      <InputsProgress id="team-inputs" rows={rows} />
      <FormCard>
        <BriefFields
          notesMaxLength={PHASE_NOTES_MAX_LENGTH}
          notesLocked={canEditNotes ? undefined : t("projects.phaseForm.notesWho")}
          disabled={disabled}
        />
      </FormCard>
      <FormCard>
        <MediaFields
          images={{
            title: t("projects.phaseForm.teamImages"),
            aside: <InputOwners rows={rows} input="gallery" />,
            uploadLabel: t("projects.files.addGalleryImages"),
            existing: phase?.gallery ?? [],
            changes: files.gallery,
            onChange: onFiles("gallery"),
          }}
          files={{
            title: t("projects.phaseForm.teamFiles"),
            aside: <InputOwners rows={rows} input="team" />,
            uploadLabel: t("projects.files.addTeamFiles"),
            existing: phase?.teamFiles ?? [],
            changes: files.team,
            onChange: onFiles("team"),
          }}
          limit={PHASE_FILE_LIMIT}
          disabled={disabled}
        />
      </FormCard>
    </div>
  );
}
