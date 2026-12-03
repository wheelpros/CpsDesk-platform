import { PHASE_NOTES_MAX_LENGTH } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/textarea";
import type { PhaseFormValues } from "../../../model/phase-form-schema";

interface NotesFieldProps {
  form: UseFormReturn<PhaseFormValues>;
  /** The Director, the phase's creator, or staff who may add or edit phases. */
  editable: boolean;
}

/** The team's notes on the phase. Anyone else sees them as they are. */
export function NotesField({ form, editable }: NotesFieldProps) {
  const { t } = useTranslation();
  const error = form.formState.errors.notes?.message;
  if (!editable) {
    const notes = form.getValues("notes");
    return (
      <div className="grid gap-2">
        <span className="text-[13px]">{t("projects.phaseForm.notes")}</span>
        <p className="rounded-control bg-canvas px-3.5 py-3 text-[13px] whitespace-pre-line">
          {notes ? <bdi>{notes}</bdi> : t("projects.phaseForm.noNotes")}
        </p>
        <p className="text-xs text-ink-muted">{t("projects.phaseForm.notesWho")}</p>
      </div>
    );
  }
  return (
    <FormField label={t("projects.phaseForm.notes")} error={error && t(error)}>
      {({ id, describedBy, isInvalid }) => (
        <Textarea
          id={id}
          dir="auto"
          rows={5}
          maxLength={PHASE_NOTES_MAX_LENGTH}
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...form.register("notes", { onChange: () => form.clearErrors("notes") })}
        />
      )}
    </FormField>
  );
}
