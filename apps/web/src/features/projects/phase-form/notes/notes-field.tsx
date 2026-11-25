import { PHASE_NOTES_MAX_LENGTH } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/textarea";
import type { PhaseFormValues } from "../phase-form-schema";

interface NotesFieldProps {
  form: UseFormReturn<PhaseFormValues>;
  /** The Director, the phase's creator, or staff who may add or edit phases. */
  editable: boolean;
  error?: string;
}

/** The team's notes on the phase. Anyone else sees them as they are. */
export function NotesField({ form, editable, error }: NotesFieldProps) {
  const { t } = useTranslation();
  if (!editable) {
    const notes = form.getValues("notes");
    return (
      <div className="grid gap-2">
        <p className="rounded-control bg-canvas px-3.5 py-3 text-[13px] whitespace-pre-line">
          {notes ? <bdi>{notes}</bdi> : t("projects.phaseForm.noNotes")}
        </p>
        <p className="text-xs text-ink-muted">{t("projects.phaseForm.notesWho")}</p>
      </div>
    );
  }
  return (
    <FormField
      label={t("projects.phaseForm.notes")}
      error={error}
      hint={`${t("projects.phaseForm.notesHint")} ${t("projects.phaseForm.notesWho")}`}
    >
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
