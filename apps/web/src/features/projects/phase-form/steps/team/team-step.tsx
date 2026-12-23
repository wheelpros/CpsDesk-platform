import {
  PHASE_TEAMMATE_LIMIT,
  type PhaseFileKind,
  type PhaseTeamOptions,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { TeamField } from "@/shared/team/team-field";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { MediaFields } from "../../parts/media-fields";
import { NotesField } from "./notes/notes-field";
import type { PhaseFormValues } from "../../model/phase-form-schema";
import { PhaseStepHeading } from "../phase-step-heading";
import { WorkFields } from "./work-fields";

interface TeamStepProps {
  form: UseFormReturn<PhaseFormValues>;
  people: PhaseTeamOptions["people"];
  phase?: StaffPhase;
  files: Record<PhaseFileKind, FileChanges>;
  onFiles: (kind: PhaseFileKind) => (changes: FileChanges) => void;
  disabled: boolean;
}

/** Step two, the agency's own: who works on it and how far they are, the brief and working files. */
export function TeamStep({ form, people, phase, files, onFiles, disabled }: TeamStepProps) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4.5">
      <PhaseStepHeading step="team" />
      <FormCard id="phase-people" title={t("projects.phaseForm.people")}>
        <Controller
          control={form.control}
          name="teammates"
          render={({ field }) => (
            <TeamField
              people={people}
              saved={phase?.teammates}
              value={field.value}
              onChange={field.onChange}
              limit={PHASE_TEAMMATE_LIMIT}
              disabled={disabled}
            />
          )}
        />
      </FormCard>
      <FormCard>
        <WorkFields form={form} />
        <NotesField form={form} editable={!phase || phase.can.editNotes} />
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
          disabled={disabled}
        />
      </FormCard>
    </div>
  );
}
