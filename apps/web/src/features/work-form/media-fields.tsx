import type { StoredFile } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import type { AcceptedFiles } from "@/shared/ui/files/accepted-files";
import { FilesBlock } from "@/shared/ui/files/files-block";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";

interface UploadList {
  title: string;
  /** A line under the title. */
  about?: string;
  uploadLabel: string;
  /** How many it holds, where the two sides differ. */
  limit?: number;
  /** Sets the shape of this side's tiles. */
  className?: string;
  existing: readonly StoredFile[];
  changes: FileChanges;
  onChange: (changes: FileChanges) => void;
}

interface MediaFieldsProps {
  images: UploadList;
  files: UploadList;
  /** How many each side holds, unless it sets its own. */
  limit: number;
  disabled: boolean;
}

/** Pictures and documents for one audience, side by side on wide screens. */
export function MediaFields({ images, files, limit, disabled }: MediaFieldsProps) {
  const { t } = useTranslation();
  const shared = { limit, disabled };
  return (
    <div className="grid gap-4.5 wide:grid-cols-2 wide:gap-6">
      <UploadSide {...shared} {...images} accepts="images" hint={t("projects.files.imageHint")} />
      <UploadSide
        {...shared}
        {...files}
        accepts="documents"
        hint={t("projects.files.documentHint")}
      />
    </div>
  );
}

interface UploadSideProps extends UploadList {
  accepts: AcceptedFiles;
  hint: string;
  limit: number;
  disabled: boolean;
}

function UploadSide({ title, about, className, ...field }: UploadSideProps) {
  return (
    <div className={className}>
      <FilesBlock title={title} hint={about}>
        <FilesField {...field} />
      </FilesBlock>
    </div>
  );
}
