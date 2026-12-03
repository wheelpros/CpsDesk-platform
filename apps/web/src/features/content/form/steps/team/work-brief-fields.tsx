import { CONTENT_NOTES_MAX_LENGTH, CONTENT_PRIORITIES } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { DatePicker } from "@/shared/ui/date-picker";
import { FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/textarea";
import type { PostFormValues } from "../../model/post-form-schema";
import { Segmented } from "../../parts/segmented";

interface WorkBriefFieldsProps {
  form: UseFormReturn<PostFormValues>;
  disabled: boolean;
}

/** Priority, due date and notes: what the team needs to do the post. */
export function WorkBriefFields({ form, disabled }: WorkBriefFieldsProps) {
  const { t } = useTranslation();
  const notesError = form.formState.errors.notes?.message;
  return (
    <>
      <div className="grid gap-4.5 tablet:grid-cols-2">
        <Controller
          control={form.control}
          name="priority"
          render={({ field }) => (
            <Segmented
              label={t("content.form.priority")}
              value={field.value}
              onChange={field.onChange}
              options={CONTENT_PRIORITIES.map((value) => ({
                value,
                label: t(`content.priority.${value}`),
              }))}
            />
          )}
        />
        <Controller
          control={form.control}
          name="dueDate"
          render={({ field }) => (
            <FormField label={t("content.form.dueDate")}>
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
      <FormField
        label={t("content.form.notes")}
        hint={t("content.form.notesHint")}
        error={notesError && t(notesError)}
      >
        {({ id, describedBy, isInvalid }) => (
          <Textarea
            id={id}
            dir="auto"
            maxLength={CONTENT_NOTES_MAX_LENGTH}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("notes")}
          />
        )}
      </FormField>
    </>
  );
}
