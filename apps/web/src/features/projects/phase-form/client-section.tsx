import {
  PHASE_FILE_LIMIT,
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  PHASE_LINK_MAX_LENGTH,
  PHASE_TITLE_MAX_LENGTH,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { ImagePicker, type ImageChange } from "@/shared/ui/image-picker";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { AudienceHeading, FormCard } from "./form-card";
import type { PhaseFormValues } from "./phase-form-schema";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";

interface ClientSectionProps {
  form: UseFormReturn<PhaseFormValues>;
  phase?: StaffPhase;
  cover: ImageChange;
  onCover: (change: ImageChange) => void;
  files: FileChanges;
  onFiles: (changes: FileChanges) => void;
  disabled: boolean;
}

/** What the client sees of the phase: its picture, words, link and files. */
export function ClientSection({
  form,
  phase,
  cover,
  onCover,
  files,
  onFiles,
  disabled,
}: ClientSectionProps) {
  const { t } = useTranslation();
  const { errors } = form.formState;
  const errorOf = (name: "title" | "link") => errors[name] && t(errors[name].message!);
  const field = (name: "title" | "link") =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  return (
    <>
      <AudienceHeading audience="client" />
      <FormCard>
        <ImagePicker
          label={t("projects.phaseForm.cover")}
          currentUrl={phase?.cover?.url ?? null}
          change={cover}
          onChange={onCover}
          disabled={disabled}
          frameClassName="aspect-auto h-44"
        />
        <FormField label={t("projects.phaseForm.title")} error={errorOf("title")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              dir="auto"
              maxLength={PHASE_TITLE_MAX_LENGTH}
              aria-required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("title")}
            />
          )}
        </FormField>
        <Controller
          control={form.control}
          name="description"
          render={({ field: description }) => (
            <div className="grid gap-2">
              <span id="phase-description-label" className="text-[13px]">
                {t("projects.phaseForm.description")}
              </span>
              <RichTextEditor
                value={description.value}
                onChange={description.onChange}
                labelId="phase-description-label"
                maxText={PHASE_DESCRIPTION_TEXT_MAX_LENGTH}
              />
            </div>
          )}
        />
        <FormField
          label={t("projects.phaseForm.link")}
          error={errorOf("link")}
          hint={t("projects.phaseForm.linkHint")}
        >
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              type="url"
              dir="ltr"
              maxLength={PHASE_LINK_MAX_LENGTH}
              placeholder="https://"
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("link")}
            />
          )}
        </FormField>
        <div className="grid gap-1">
          <h3 className="text-[13px]">{t("projects.phaseForm.clientFiles")}</h3>
          <p className="text-xs text-ink-muted">{t("projects.phaseForm.clientFilesHint")}</p>
        </div>
        <FilesField
          uploadLabel={t("projects.files.addClientFiles")}
          hint={t("projects.files.documentHint")}
          accepts="documents"
          limit={PHASE_FILE_LIMIT}
          existing={phase?.clientFiles ?? []}
          changes={files}
          onChange={onFiles}
          disabled={disabled}
        />
      </FormCard>
    </>
  );
}
