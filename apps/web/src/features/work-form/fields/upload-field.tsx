import type { StoredFile } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { AcceptedFiles } from "@/shared/ui/files/accepted-files";
import { FilesBlock } from "@/shared/ui/files/files-block";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";

export interface UploadList {
  title: string;
  /** A line under the title. */
  about?: string;
  /** Beside the title, such as who fills it in. */
  aside?: ReactNode;
  uploadLabel: string;
  /** Sets the shape of its tiles. */
  className?: string;
  existing: readonly StoredFile[];
  changes: FileChanges;
  onChange: (changes: FileChanges) => void;
}

interface UploadFieldProps extends UploadList {
  accepts: AcceptedFiles;
  limit: number;
  disabled: boolean;
}

/** One titled list of pictures or documents. */
export function UploadField({ title, about, aside, className, ...field }: UploadFieldProps) {
  const { t } = useTranslation();
  const isImages = field.accepts === "images";
  return (
    <div className={className}>
      <FilesBlock title={title} hint={about} aside={aside}>
        <FilesField
          {...field}
          hint={t(isImages ? "projects.files.imageHint" : "projects.files.documentHint")}
        />
      </FilesBlock>
    </div>
  );
}
