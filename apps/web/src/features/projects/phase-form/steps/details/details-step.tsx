import {
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  PHASE_LINK_MAX_LENGTH,
  PHASE_TITLE_MAX_LENGTH,
  type PhaseFileKind,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { FIELD_LABEL, FormField } from "@/shared/ui/form-field";
import { ImagePicker, type ImageChange } from "@/shared/ui/image-picker";
import { Input } from "@/shared/ui/input";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { MediaFields } from "../../parts/media-fields";
import type { PhaseFormValues } from "../../model/phase-form-schema";
import { PhaseStepHeading } from "../phase-step-heading";

interface DetailsStepProps {
  form: UseFormReturn<PhaseFormValues>;
  phase?: StaffPhase;
  cover: ImageChange;
  onCover: (change: ImageChange) => void;
  files: Record<PhaseFileKind, FileChanges>;
  onFiles: (kind: PhaseFileKind) => (changes: FileChanges) => void;
  disabled: boolean;
}

/** Step one, what the client sees: the phase's cover, words, link, pictures and files. */
export function DetailsStep({
  form,
  phase,
  cover,
  onCover,
  files,
  onFiles,
  disabled,
}: DetailsStepProps) {
  const { t } = useTranslation();
  const descriptionLabel = useId();
  const { errors } = form.formState;
  const errorOf = (name: "title" | "link") => errors[name] && t(errors[name].message!);
  const field = (name: "title" | "link") =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  return (
    <div className="grid gap-4.5">
      <PhaseStepHeading step="details" />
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
              <span id={descriptionLabel} className={FIELD_LABEL}>
                {t("projects.phaseForm.description")}
              </span>
              <RichTextEditor
                value={description.value}
                onChange={description.onChange}
                labelId={descriptionLabel}
                maxText={PHASE_DESCRIPTION_TEXT_MAX_LENGTH}
              />
            </div>
          )}
        />
        <FormField label={t("projects.phaseForm.link")} error={errorOf("link")}>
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
      </FormCard>
      <FormCard>
        <MediaFields
          images={{
            title: t("projects.phaseForm.clientImages"),
            uploadLabel: t("projects.files.addClientImages"),
            existing: phase?.clientImages ?? [],
            changes: files.client_images,
            onChange: onFiles("client_images"),
          }}
          files={{
            title: t("projects.phaseForm.clientFiles"),
            uploadLabel: t("projects.files.addClientFiles"),
            existing: phase?.clientFiles ?? [],
            changes: files.client,
            onChange: onFiles("client"),
          }}
          disabled={disabled}
        />
      </FormCard>
    </div>
  );
}
