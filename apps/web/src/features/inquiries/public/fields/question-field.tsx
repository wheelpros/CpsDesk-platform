import {
  INQUIRY_PARAGRAPH_MAX_LENGTH,
  INQUIRY_TEXT_MAX_LENGTH,
  type InquiryQuestion,
} from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import type { LeadFormValues } from "../model/lead-form-schema";
import { ChecklistField } from "./checklist-field";

interface QuestionFieldProps {
  form: UseFormReturn<LeadFormValues>;
  question: InquiryQuestion;
}

/** One of the inquiry's questions: a line, a paragraph, or a checklist. */
export function QuestionField({ form, question }: QuestionFieldProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  const name = `answers.${question.id}` as const;
  if (question.type === "checklist") {
    return <ChecklistField form={form} question={question} error={errorOf(name)} />;
  }
  const Control = question.type === "paragraph" ? Textarea : Input;
  return (
    <FormField
      label={question.prompt}
      help={question.required ? undefined : t("inquiries.answer.optional")}
      error={errorOf(name)}
    >
      {({ id, describedBy, placeholder, isInvalid }) => (
        <Control
          id={id}
          dir="auto"
          maxLength={
            question.type === "paragraph" ? INQUIRY_PARAGRAPH_MAX_LENGTH : INQUIRY_TEXT_MAX_LENGTH
          }
          aria-required={question.required || undefined}
          placeholder={placeholder}
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...(question.type === "paragraph" && { rows: 4 })}
          {...form.register(name, { onChange: () => form.clearErrors(name) })}
        />
      )}
    </FormField>
  );
}
