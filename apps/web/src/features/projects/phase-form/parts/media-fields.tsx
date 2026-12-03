import { PHASE_FILE_LIMIT, type StoredFile } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FilesBlock } from "@/shared/ui/files/files-block";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";

interface UploadList {
  title: string;
  uploadLabel: string;
  existing: readonly StoredFile[];
  changes: FileChanges;
  onChange: (changes: FileChanges) => void;
}

interface MediaFieldsProps {
  images: UploadList;
  files: UploadList;
  disabled: boolean;
}

/** A phase's pictures and documents for one audience, side by side on wide screens. */
export function MediaFields({ images, files, disabled }: MediaFieldsProps) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4.5 wide:grid-cols-2 wide:gap-6">
      <FilesBlock title={images.title}>
        <FilesField
          uploadLabel={images.uploadLabel}
          hint={t("projects.files.imageHint")}
          accepts="images"
          limit={PHASE_FILE_LIMIT}
          existing={images.existing}
          changes={images.changes}
          onChange={images.onChange}
          disabled={disabled}
        />
      </FilesBlock>
      <FilesBlock title={files.title}>
        <FilesField
          uploadLabel={files.uploadLabel}
          hint={t("projects.files.documentHint")}
          accepts="documents"
          limit={PHASE_FILE_LIMIT}
          existing={files.existing}
          changes={files.changes}
          onChange={files.onChange}
          disabled={disabled}
        />
      </FilesBlock>
    </div>
  );
}
