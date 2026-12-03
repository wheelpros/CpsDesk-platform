import { CONTENT_FILE_LIMIT, type StaffPost } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { FilesBlock } from "@/shared/ui/files/files-block";

interface TeamMediaProps {
  post?: StaffPost;
  images: FileChanges;
  onImages: (changes: FileChanges) => void;
  files: FileChanges;
  onFiles: (changes: FileChanges) => void;
  disabled: boolean;
}

/** The team's own images and working files, side by side like the post's media. */
export function TeamMedia(props: TeamMediaProps) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4.5 wide:grid-cols-2 wide:gap-6">
      <FilesBlock title={t("content.form.images")}>
        <FilesField
          uploadLabel={t("projects.files.addImages")}
          hint={t("projects.files.imageHint")}
          accepts="images"
          limit={CONTENT_FILE_LIMIT}
          existing={props.post?.teamImages ?? []}
          changes={props.images}
          onChange={props.onImages}
          disabled={props.disabled}
        />
      </FilesBlock>
      <FilesBlock title={t("content.form.files")}>
        <FilesField
          uploadLabel={t("projects.files.addTeamFiles")}
          hint={t("projects.files.documentHint")}
          accepts="documents"
          limit={CONTENT_FILE_LIMIT}
          existing={props.post?.teamFiles ?? []}
          changes={props.files}
          onChange={props.onFiles}
          disabled={props.disabled}
        />
      </FilesBlock>
    </div>
  );
}
