import {
  PHASE_DESCRIPTION_TEXT_MAX_LENGTH,
  PHASE_FILE_LIMIT,
  PHASE_LINK_MAX_LENGTH,
  PHASE_TITLE_MAX_LENGTH,
  type PhaseFileKind,
  type PhaseInput,
  type StaffPhase,
} from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { LinkField } from "@/features/work-form/fields/link-field";
import { RichTextField } from "@/features/work-form/fields/rich-text-field";
import { TitleField } from "@/features/work-form/fields/title-field";
import { InputOwners } from "@/features/work-form/inputs/input-owners";
import type { InputRow } from "@/features/work-form/inputs/input-rows";
import { MediaFields } from "@/features/work-form/media-fields";
import { WorkStepHeading } from "@/features/work-form/work-step-heading";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { ImagePicker, type ImageChange } from "@/shared/ui/image-picker";
import type { PhaseFormValues } from "../../model/phase-form-schema";

interface DetailsStepProps {
  phase?: StaffPhase;
  cover: ImageChange;
  onCover: (change: ImageChange) => void;
  files: Record<PhaseFileKind, FileChanges>;
  onFiles: (kind: PhaseFileKind) => (changes: FileChanges) => void;
  /** Who was asked to fill in what. */
  rows: readonly InputRow<PhaseInput>[];
  disabled: boolean;
}

/** Step one, what the client sees: the phase's cover, words, link, pictures and files. */
export function DetailsStep(props: DetailsStepProps) {
  const { phase, cover, onCover, files, onFiles, rows, disabled } = props;
  const { t } = useTranslation();
  return (
    <div className="grid gap-4.5">
      <WorkStepHeading audience="client" copy="projects.phaseForm.steps.details" />
      <FormCard>
        <ImagePicker
          label={t("projects.phaseForm.cover")}
          aside={<InputOwners rows={rows} input="cover" />}
          currentUrl={phase?.cover?.url ?? null}
          change={cover}
          onChange={onCover}
          disabled={disabled}
          frameClassName="aspect-auto h-44"
        />
        <TitleField label={t("projects.phaseForm.title")} maxLength={PHASE_TITLE_MAX_LENGTH} />
        <RichTextField<PhaseFormValues>
          name="description"
          label={t("projects.phaseForm.description")}
          aside={<InputOwners rows={rows} input="description" />}
          maxText={PHASE_DESCRIPTION_TEXT_MAX_LENGTH}
        />
        <LinkField
          maxLength={PHASE_LINK_MAX_LENGTH}
          aside={<InputOwners rows={rows} input="link" />}
        />
      </FormCard>
      <FormCard>
        <MediaFields
          images={{
            title: t("projects.phaseForm.clientImages"),
            aside: <InputOwners rows={rows} input="client_images" />,
            uploadLabel: t("projects.files.addClientImages"),
            existing: phase?.clientImages ?? [],
            changes: files.client_images,
            onChange: onFiles("client_images"),
          }}
          files={{
            title: t("projects.phaseForm.clientFiles"),
            aside: <InputOwners rows={rows} input="client" />,
            uploadLabel: t("projects.files.addClientFiles"),
            existing: phase?.clientFiles ?? [],
            changes: files.client,
            onChange: onFiles("client"),
          }}
          limit={PHASE_FILE_LIMIT}
          disabled={disabled}
        />
      </FormCard>
    </div>
  );
}
