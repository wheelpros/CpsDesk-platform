import {
  CONTENT_CAPTION_TEXT_MAX_LENGTH,
  CONTENT_IMAGE_LIMIT,
  CONTENT_LINK_MAX_LENGTH,
  CONTENT_SHAPES,
  type StoredFile,
} from "@cpsdesk/contracts";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { LinkField } from "@/features/work-form/fields/link-field";
import { RichTextField } from "@/features/work-form/fields/rich-text-field";
import { FilesBlock } from "@/shared/ui/files/files-block";
import { FilesField, type FileChanges } from "@/shared/ui/files/files-field";
import { Segmented } from "@/shared/ui/segmented";
import { SHAPE_TILES } from "../../../shape/shape-classes";
import { ShapeFrame } from "../../../shape/shape-frame";
import { ShapeLayout } from "../../../shape/shape-layout";
import type { PostFormValues } from "../../model/post-form-schema";

interface PostCompositionProps {
  saved: readonly StoredFile[];
  images: FileChanges;
  onImages: (changes: FileChanges) => void;
  disabled: boolean;
}

/** The post's shape, with its images and words laid out the way that shape will show them. */
export function PostComposition({ saved, images, onImages, disabled }: PostCompositionProps) {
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
      <ShapeLayout
        shape={shape}
        pictures={
          <div className={SHAPE_TILES[shape]}>
            <FilesBlock title={t("content.form.images")} hint={t("content.form.imagesHint")}>
              <FilesField
                uploadLabel={t("projects.files.addImages")}
                hint={t("projects.files.imageHint")}
                accepts="images"
                limit={CONTENT_IMAGE_LIMIT}
                existing={saved}
                changes={images}
                onChange={onImages}
                disabled={disabled}
              />
            </FilesBlock>
          </div>
        }
        words={
          <>
            <RichTextField<PostFormValues>
              name="caption"
              label={t("content.form.caption")}
              maxText={CONTENT_CAPTION_TEXT_MAX_LENGTH}
            />
            <LinkField maxLength={CONTENT_LINK_MAX_LENGTH} />
          </>
        }
      />
    </>
  );
}
