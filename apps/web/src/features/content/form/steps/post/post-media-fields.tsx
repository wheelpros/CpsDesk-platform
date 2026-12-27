import {
  CONTENT_FILE_LIMIT,
  CONTENT_IMAGE_LIMIT,
  CONTENT_SHAPES,
  type ContentFileKind,
  type StaffPost,
} from "@cpsdesk/contracts";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { MediaFields } from "@/features/work-form/media-fields";
import type { FileChanges } from "@/shared/ui/files/files-field";
import { Segmented } from "@/shared/ui/segmented";
import { SHAPE_TILES } from "../../../shape/shape-classes";
import { ShapeFrame } from "../../../shape/shape-frame";
import type { PostFormValues } from "../../model/post-form-schema";

interface PostMediaFieldsProps {
  post?: StaffPost;
  files: Record<ContentFileKind, FileChanges>;
  onFiles: (kind: ContentFileKind) => (changes: FileChanges) => void;
  disabled: boolean;
}

/** The post's shape, its images as tiles of that shape, and the files beside them. */
export function PostMediaFields({ post, files, onFiles, disabled }: PostMediaFieldsProps) {
  const { t } = useTranslation();
  const form = useFormContext<PostFormValues>();
  const shape = form.watch("shape");
  return (
    <>
      <Controller
        control={form.control}
        name="shape"
        render={({ field }) => (
          <Segmented
            label={t("content.form.shape")}
            value={field.value}
            onChange={field.onChange}
            options={CONTENT_SHAPES.map((value) => ({
              value,
              label: t(`content.shape.${value}`),
              icon: <ShapeFrame shape={value} />,
            }))}
          />
        )}
      />
      <MediaFields
        images={{
          title: t("content.form.images"),
          about: t("content.form.imagesHint"),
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
          uploadLabel: t("projects.files.addClientFiles"),
          existing: post?.clientFiles ?? [],
          changes: files.client,
          onChange: onFiles("client"),
        }}
        limit={CONTENT_FILE_LIMIT}
        disabled={disabled}
      />
    </>
  );
}
