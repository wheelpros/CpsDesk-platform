import { INQUIRY_SLUG_MAX_LENGTH } from "@cpsdesk/contracts";
import { TriangleAlert } from "lucide-react";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { publicLinkOf } from "../../../common/public-link";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { useErrorOf } from "@/shared/hooks/use-error-of";

interface SlugFieldProps {
  form: UseFormReturn<InquiryFormValues>;
  savedSlug: string | null;
}

/** The end of the public link, typed in Latin, with the whole link shown and a warning when a saved one changes. */
export function SlugField({ form, savedSlug }: SlugFieldProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  const slug = form.watch("slug");
  const moved = Boolean(savedSlug && slug.trim() !== savedSlug);

  return (
    <div className="grid gap-2">
      <FormField
        label={t("inquiries.builder.slug")}
        help={t("inquiries.builder.slugHint")}
        error={errorOf("slug")}
      >
        {({ id, describedBy, placeholder, isInvalid }) => (
          <Input
            id={id}
            dir="ltr"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={INQUIRY_SLUG_MAX_LENGTH}
            aria-required
            placeholder={placeholder}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("slug", { onChange: () => form.clearErrors("slug") })}
          />
        )}
      </FormField>
      {slug && (
        <p className="text-xs text-ink-muted">
          {t("inquiries.builder.linkPreview")}{" "}
          <span dir="ltr" className="font-mono text-ink">
            {publicLinkOf(slug.trim())}
          </span>
        </p>
      )}
      {moved && (
        <p role="status" className="flex items-start gap-2 text-xs text-warn">
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {t("inquiries.builder.slugMoved")}
        </p>
      )}
    </div>
  );
}
