import {
  CONTENT_FILE_LIMIT,
  CONTENT_IMAGE_LIMIT,
  type ContentFileKind,
  type PostInput,
  type StaffPost,
} from "@cpsdesk/contracts";
import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { InputOwners } from "@/features/work-form/inputs/input-owners";
import type { InputRow } from "@/features/work-form/inputs/input-rows";
import { MediaFields } from "@/features/work-form/media-fields";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { SHAPE_TILES } from "../../../shape/shape-classes";
import type { PostFormValues } from "../../model/post-form-schema";

interface PostMediaFieldsProps {
  post?: StaffPost;
  files: Record<ContentFileKind, FileChanges>;
  onFiles: (kind: ContentFileKind) => (changes: FileChanges) => void;
  rows: readonly InputRow<PostInput>[];
  disabled: boolean;
}

/** The post's images, as tiles of its shape, and the files beside them. */
export function PostMediaFields(props: PostMediaFieldsProps) {
  const { post, files, onFiles, rows, disabled } = props;
  const { t } = useTranslation();
  const form = useFormContext<PostFormValues>();
  const shape = form.watch("shape");
  return (
    <MediaFields
      images={{
        title: t("content.form.images"),
        about: t("content.form.imagesHint"),
        aside: <InputOwners rows={rows} input="image" />,
        uploadLabel: t("projects.files.addImages"),
        limit: CONTENT_IMAGE_LIMIT,
        className: SHAPE_TILES[shape],
        existing: post?.images ?? [],
        changes: files.image,
        onChange: onFiles("image"),
      }}
      files={{
        title: t("content.form.clientFiles"),
        about: t("content.form.clientFilesHint"),
        aside: <InputOwners rows={rows} input="client" />,
        uploadLabel: t("projects.files.addClientFiles"),
        existing: post?.clientFiles ?? [],
        changes: files.client,
        onChange: onFiles("client"),
      }}
      limit={CONTENT_FILE_LIMIT}
      disabled={disabled}
    />
  );
}
