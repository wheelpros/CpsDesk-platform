import {
  CONTENT_FILE_LIMIT,
  CONTENT_NOTES_MAX_LENGTH,
  CONTENT_PRIORITIES,
  type ContentTeamOptions,
  type StaffPost,
} from "@cpsdesk/contracts";
import { X } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Combobox } from "@/shared/ui/combobox";
import { DatePicker } from "@/shared/ui/date-picker";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { FormField } from "@/shared/ui/form-field";
import { Textarea } from "@/shared/ui/textarea";
import { WorkStatusPill } from "../details/own-part";
import type { PostFormValues } from "./post-form-schema";
import { FilesBlock } from "./post-step";
import { Segmented } from "./segmented";
import { StepHeading } from "./step-heading";

interface TeamStepProps {
  form: UseFormReturn<PostFormValues>;
  people: ContentTeamOptions["people"] | undefined;
  post?: StaffPost;
  teamFiles: FileChanges;
  onTeamFiles: (changes: FileChanges) => void;
  disabled: boolean;
}

/** Step two, the agency's own: who works on it, how pressing it is, the brief and working files. */
export function TeamStep({ form, people, post, teamFiles, onTeamFiles, disabled }: TeamStepProps) {
  const { t } = useTranslation();
  const notesError = form.formState.errors.notes?.message;
  return (
    <div className="grid gap-4.5">
      <StepHeading step="team" />
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
        <Controller
          control={form.control}
          name="teammates"
          render={({ field }) => (
            <PeoplePicker
              people={people}
              post={post}
              value={field.value}
              onChange={field.onChange}
              disabled={disabled || (post ? !post.can.manage : false)}
            />
          )}
        />
      </Card>
      <Card className="grid gap-4.5 px-4 py-5 tablet:px-6">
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
      </Card>
    </div>
  );
}

type Teammate = PostFormValues["teammates"][number];

interface PeoplePickerProps {
  people: ContentTeamOptions["people"] | undefined;
  post?: StaffPost;
  value: Teammate[];
  onChange: (value: Teammate[]) => void;
  disabled: boolean;
}

/** Who works on the post, from the client's team. Each person sets their own progress later. */
function PeoplePicker({ people, post, value, onChange, disabled }: PeoplePickerProps) {
  const { t } = useTranslation();
  const saved = new Map(post?.teammates.map((person) => [person.id, person]));
  const rows = value.map(({ userId }) => {
    const option = people?.find((person) => person.id === userId);
    const savedPerson = saved.get(userId);
    return {
      id: userId,
      name: option?.name ?? savedPerson?.name ?? "",
      role: option?.role ?? savedPerson?.role ?? null,
      status: savedPerson?.status ?? null,
    };
  });
  const options = (people ?? [])
    .filter((person) => !value.some((chosen) => chosen.userId === person.id))
    .map((person) => ({
      value: person.id,
      label: person.name,
      description: t(`roles.${person.role}`),
    }));

  return (
    <div className="grid gap-3.5">
      <span className="text-[13px] font-bold">{t("content.form.people")}</span>
      {rows.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-3 px-3.5 py-2.5">
              <div className="grid min-w-0 flex-1">
                <bdi className="truncate text-[13px] font-bold">{row.name}</bdi>
                {row.role && (
                  <span className="text-xs text-ink-muted">{t(`roles.${row.role}`)}</span>
                )}
              </div>
              {row.status && <WorkStatusPill status={row.status} />}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={t("content.form.removePerson", { name: row.name })}
                onClick={() => onChange(value.filter((person) => person.userId !== row.id))}
                disabled={disabled}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-field-line px-4 py-5 text-center text-[13px] text-ink-muted">
          {t("content.form.noPeople")}
        </p>
      )}
      <Combobox
        options={options}
        placeholder={t("content.form.addPeople")}
        label={t("content.form.addPeople")}
        searchPlaceholder={t("content.form.searchPeople")}
        emptyText={t("content.form.noTeamOptions")}
        onSelect={(option) => onChange([...value, { userId: option.value }])}
        disabled={disabled || !people}
        className="tablet:w-64"
      />
      <p className="text-xs text-ink-muted">{t("content.form.peopleHint")}</p>
    </div>
  );
}
