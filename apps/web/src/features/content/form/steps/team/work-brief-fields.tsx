import {
  CONTENT_FILE_LIMIT,
  CONTENT_NOTES_MAX_LENGTH,
  CONTENT_PRIORITIES,
  type StaffPost,
} from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { DatePicker } from "@/shared/ui/date-picker";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/textarea";
import type { PostFormValues } from "../../model/post-form-schema";
import { FilesBlock } from "../../parts/files-block";
import { Segmented } from "../../parts/segmented";

interface WorkBriefFieldsProps {
  form: UseFormReturn<PostFormValues>;
  post?: StaffPost;
  teamFiles: FileChanges;
  onTeamFiles: (changes: FileChanges) => void;
  disabled: boolean;
}

/** Priority, due date, notes and working files: what the team needs to do the post. */
export function WorkBriefFields({
  form,
  post,
  teamFiles,
  onTeamFiles,
  disabled,
}: WorkBriefFieldsProps) {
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
      <FilesBlock title={t("content.form.teamFiles")} hint={t("content.form.teamFilesHint")}>
        <FilesField
          uploadLabel={t("projects.files.addTeamFiles")}
          hint={t("projects.files.documentHint")}
          accepts="documents"
          limit={CONTENT_FILE_LIMIT}
          existing={post?.teamFiles ?? []}
          changes={teamFiles}
          onChange={onTeamFiles}
          disabled={disabled}
        />
      </FilesBlock>
    </>
  );
}
