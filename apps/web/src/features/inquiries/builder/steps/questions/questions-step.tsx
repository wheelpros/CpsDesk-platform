import { INQUIRY_THANK_YOU_MAX_LENGTH } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { FormCard } from "@/shared/ui/form-steps/form-card";
import { Textarea } from "@/shared/ui/textarea";
import type { InquiryFormValues } from "../../model/inquiry-form-schema";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import { InquiryStepHeading } from "../inquiry-step-heading";
import { ContactRules } from "./contact-rules";
import { QuestionList } from "./question-list";

interface QuestionsStepProps {
  form: UseFormReturn<InquiryFormValues>;
  /** Leads already in: their answers stay even if a question goes. */
  leadCount: number;
}

/** Step two, what visitors answer: how to reach them, the questions, and the thank-you. */
export function QuestionsStep({ form, leadCount }: QuestionsStepProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  return (
    <div className="grid gap-4.5">
      <InquiryStepHeading step="questions" />
      <ContactRules form={form} />
      <QuestionList form={form} leadCount={leadCount} />
      <FormCard>
        <FormField
          label={t("inquiries.builder.thankYou")}
          help={t("inquiries.builder.thankYouHint")}
          error={errorOf("thankYou")}
        >
          {({ id, describedBy, placeholder, isInvalid }) => (
            <Textarea
              id={id}
              dir="auto"
              rows={3}
              maxLength={INQUIRY_THANK_YOU_MAX_LENGTH}
              placeholder={placeholder}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("thankYou", { onChange: () => form.clearErrors("thankYou") })}
            />
          )}
        </FormField>
      </FormCard>
    </div>
  );
}
