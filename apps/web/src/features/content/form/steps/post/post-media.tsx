import { CONTENT_FILE_LIMIT, CONTENT_IMAGE_LIMIT, type StaffPost } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { FilesBlock } from "@/shared/ui/files/files-block";

interface PostMediaProps {
  post?: StaffPost;
  images: FileChanges;
  onImages: (changes: FileChanges) => void;
  clientFiles: FileChanges;
  onClientFiles: (changes: FileChanges) => void;
  disabled: boolean;
}

/** The post's images, the first being its cover, and the files the client can download. */
export function PostMedia(props: PostMediaProps) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4.5 wide:grid-cols-2 wide:gap-6">
      <FilesBlock title={t("content.form.images")} hint={t("content.form.imagesHint")}>
        <FilesField
          uploadLabel={t("projects.files.addImages")}
          hint={t("projects.files.imageHint")}
          accepts="images"
          limit={CONTENT_IMAGE_LIMIT}
          existing={props.post?.images ?? []}
          changes={props.images}
          onChange={props.onImages}
          disabled={props.disabled}
        />
      </FilesBlock>
      <FilesBlock title={t("content.form.clientFiles")} hint={t("content.form.clientFilesHint")}>
        <FilesField
          uploadLabel={t("projects.files.addClientFiles")}
          hint={t("projects.files.documentHint")}
          accepts="documents"
          limit={CONTENT_FILE_LIMIT}
          existing={props.post?.clientFiles ?? []}
          changes={props.clientFiles}
          onChange={props.onClientFiles}
          disabled={props.disabled}
        />
      </FilesBlock>
    </div>
  );
}
