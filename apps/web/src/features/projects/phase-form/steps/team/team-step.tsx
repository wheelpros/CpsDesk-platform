import type { PhaseFileKind, PhaseTeamOptions, StaffPhase } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { FilesCard } from "../../files/files-card";
import { FormCard } from "../../form-card";
import { NotesField } from "../../notes/notes-field";
import { PeopleField } from "../../people/people-field";
import type { PhaseFormValues } from "../../phase-form-schema";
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
            <PeopleField
              people={people}
              value={field.value}
              onChange={field.onChange}
              phase={phase}
              disabled={disabled}
            />
          )}
        />
      </FormCard>
      <FormCard>
        <WorkFields form={form} />
        <NotesField form={form} editable={!phase || phase.can.editNotes} />
      </FormCard>
      <FilesCard phase={phase} files={files} onFiles={onFiles} disabled={disabled} />
    </div>
  );
}
