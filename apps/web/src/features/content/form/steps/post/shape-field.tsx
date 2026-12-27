import { CONTENT_SHAPES } from "@cpsdesk/contracts";
import { Controller, useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Segmented } from "@/shared/ui/segmented";
import { ShapeFrame } from "../../../shape/shape-frame";
import type { PostFormValues } from "../../model/post-form-schema";

/** The proportions the post's pictures will have. */
export function ShapeField() {
  const { t } = useTranslation();
  const { control } = useFormContext<PostFormValues>();
  return (
    <Controller
      control={control}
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
  );
}
