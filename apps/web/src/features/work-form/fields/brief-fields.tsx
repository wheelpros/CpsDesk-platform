import { PHASE_PRIORITIES } from "@cpsdesk/contracts";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Segmented } from "@/shared/ui/segmented";
import { Textarea } from "@/shared/ui/textarea";

interface Brief {
  priority: (typeof PHASE_PRIORITIES)[number];
  dueDate: string;
  notes: string;
}

interface BriefFieldsProps {
  notesMaxLength: number;
  /** For those who may read the notes but not change them: why. */
  notesLocked?: string;
  disabled: boolean;
}

/** What the team needs to do the work: how pressing it is, when it is due, and notes. */
export function BriefFields({ notesMaxLength, notesLocked, disabled }: BriefFieldsProps) {
  const { t } = useTranslation();
  const form = useFormContext<Brief>();
  return (
    <>
      <div className="grid gap-4.5 tablet:grid-cols-2">
        <Controller
          control={form.control}
          name="priority"
          render={({ field }) => (
            <Segmented
              label={t("workForm.priority")}
              value={field.value}
              onChange={field.onChange}
              options={PHASE_PRIORITIES.map((value) => ({
                value,
                label: t(`projects.priority.${value}`),
              }))}
            />
          )}
        />
        <Controller
          control={form.control}
          name="dueDate"
          render={({ field }) => (
            <FormField label={t("workForm.dueDate")}>
              {({ id }) => (
                <DatePicker
                  id={id}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={t("projects.form.pickDate")}
                  clearLabel={t("projects.form.clearDate")}
                  disabled={disabled}
                />
              )}
            </FormField>
          )}
        />
      </div>
      {notesLocked ? <LockedNotes why={notesLocked} /> : <NotesField maxLength={notesMaxLength} />}
    </>
  );
}

function NotesField({ maxLength }: { maxLength: number }) {
  const { t } = useTranslation();
  const form = useFormContext<Brief>();
  const errorOf = useErrorOf(form);
  return (
    <FormField label={t("workForm.notes")} error={errorOf("notes")}>
      {({ id, describedBy, isInvalid }) => (
        <Textarea
          id={id}
          dir="auto"
          rows={5}
          maxLength={maxLength}
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...form.register("notes", { onChange: () => form.clearErrors("notes") })}
        />
      )}
    </FormField>
  );
}

function LockedNotes({ why }: { why: string }) {
  const { t } = useTranslation();
  const notes = useFormContext<Brief>().getValues("notes");
  return (
    <div className="grid gap-2">
      <span className="text-[13px]">{t("workForm.notes")}</span>
      <p className="rounded-control bg-canvas px-3.5 py-3 text-[13px] whitespace-pre-line">
        {notes ? <bdi>{notes}</bdi> : t("workForm.noNotes")}
      </p>
      <p className="text-xs text-ink-muted">{why}</p>
    </div>
  );
}
