import {
  PHASE_FILE_LIMIT,
  PHASE_NOTES_MAX_LENGTH,
  PHASE_TEAMMATE_LIMIT,
  type PhaseFileKind,
  type PhaseTeamOptions,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { BriefFields } from "@/features/work-form/fields/brief-fields";
import { TeamMembersField } from "@/features/work-form/fields/team-members-field";
import { MediaFields } from "@/features/work-form/media-fields";
import { WorkStepHeading } from "@/features/work-form/work-step-heading";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";

interface TeamStepProps {
  people: PhaseTeamOptions["people"];
  phase?: StaffPhase;
  files: Record<PhaseFileKind, FileChanges>;
  onFiles: (kind: PhaseFileKind) => (changes: FileChanges) => void;
  disabled: boolean;
}

/** Step two, the agency's own: who works on it and how far they are, the brief and working files. */
export function TeamStep({ people, phase, files, onFiles, disabled }: TeamStepProps) {
  const { t } = useTranslation();
  const canEditNotes = !phase || phase.can.editNotes;
  return (
    <div className="grid gap-4.5">
      <WorkStepHeading audience="team" copy="projects.phaseForm.steps.team" />
      <FormCard id="phase-people" title={t("projects.phaseForm.people")}>
        <TeamMembersField
          people={people}
          saved={phase?.teammates}
          limit={PHASE_TEAMMATE_LIMIT}
          disabled={disabled}
        />
      </FormCard>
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
            uploadLabel: t("projects.files.addGalleryImages"),
            existing: phase?.gallery ?? [],
            changes: files.gallery,
            onChange: onFiles("gallery"),
          }}
          files={{
            title: t("projects.phaseForm.teamFiles"),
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
