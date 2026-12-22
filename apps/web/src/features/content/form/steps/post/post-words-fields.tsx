import { CONTENT_CAPTION_TEXT_MAX_LENGTH, CONTENT_LINK_MAX_LENGTH } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FIELD_LABEL, FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";
import type { PostFormValues } from "../../model/post-form-schema";

/** The post's caption and link. */
export function PostWordsFields({ form }: { form: UseFormReturn<PostFormValues> }) {
  const { t } = useTranslation();
  const { errors } = form.formState;
  const linkError = errors.link?.message;
  const captionError = errors.caption?.message;
  return (
    <>
      <Controller
        control={form.control}
        name="caption"
        render={({ field: caption }) => (
          <div className="grid gap-2">
            <span id="post-caption-label" className={FIELD_LABEL}>
              {t("content.form.caption")}
            </span>
            <RichTextEditor
              value={caption.value}
              onChange={(html) => {
                form.clearErrors("caption");
                caption.onChange(html);
              }}
              labelId="post-caption-label"
              maxText={CONTENT_CAPTION_TEXT_MAX_LENGTH}
              describedBy={captionError ? "post-caption-error" : undefined}
            />
            {captionError && (
              <p id="post-caption-error" role="alert" className="text-[13px] text-danger">
                {t(captionError)}
              </p>
            )}
          </div>
        )}
      />
      <FormField label={t("content.form.link")} error={linkError && t(linkError)}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            type="url"
            dir="ltr"
            maxLength={CONTENT_LINK_MAX_LENGTH}
            placeholder="https://"
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("link", { onChange: () => form.clearErrors("link") })}
          />
        )}
      </FormField>
    </>
  );
}
