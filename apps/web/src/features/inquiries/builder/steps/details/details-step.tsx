import { INQUIRY_INTRO_MAX_LENGTH, INQUIRY_TITLE_MAX_LENGTH } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { slugFrom } from "../../model/slug";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { InquiryStepHeading } from "../inquiry-step-heading";
import { SlugField } from "./slug-field";

interface DetailsStepProps {
  form: UseFormReturn<InquiryFormValues>;
  /** The link as saved, so changing a live one can be warned about. */
  savedSlug: string | null;
}

/** Step one, what visitors read first: the title, an introduction and the form's link. */
export function DetailsStep({ form, savedSlug }: DetailsStepProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  /** A new inquiry's link follows its title until someone types their own. */
  const followTitle = (title: string) => {
    if (savedSlug || form.getFieldState("slug").isDirty) return;
    form.setValue("slug", slugFrom(title));
    form.clearErrors("slug");
  };

  return (
    <div className="grid gap-4.5">
      <InquiryStepHeading step="details" />
      <FormCard>
        <FormField label={t("inquiries.builder.title")} error={errorOf("title")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              dir="auto"
              maxLength={INQUIRY_TITLE_MAX_LENGTH}
              aria-required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("title", {
                onChange: (event: { target: { value: string } }) => {
                  form.clearErrors("title");
                  followTitle(event.target.value);
                },
              })}
            />
          )}
        </FormField>
        <FormField
          label={t("inquiries.builder.intro")}
          help={t("inquiries.builder.introHint")}
          error={errorOf("intro")}
        >
          {({ id, describedBy, placeholder, isInvalid }) => (
            <Textarea
              id={id}
              dir="auto"
              rows={4}
              maxLength={INQUIRY_INTRO_MAX_LENGTH}
              placeholder={placeholder}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("intro", { onChange: () => form.clearErrors("intro") })}
            />
          )}
        </FormField>
        <SlugField form={form} savedSlug={savedSlug} />
      </FormCard>
    </div>
  );
}
