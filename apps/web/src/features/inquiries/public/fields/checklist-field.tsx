import type { InquiryQuestion } from "@cpsdesk/contracts";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toggleChoice } from "@/shared/lib/choices";
import { FIELD_LABEL } from "@/shared/ui/form-field";
import type { LeadFormValues } from "../model/lead-form-schema";

interface ChecklistFieldProps {
  form: UseFormReturn<LeadFormValues>;
  question: InquiryQuestion;
  error?: string;
}

/** A checklist question: tick boxes, or radio buttons when one choice is asked for. */
export function ChecklistField({ form, question, error }: ChecklistFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const messageId = `${id}-message`;
  const name = `answers.${question.id}` as const;
  const hint = question.required ? null : t("inquiries.answer.optional");
  const message = error ?? hint;

  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <fieldset
          aria-describedby={message ? messageId : undefined}
          aria-invalid={Boolean(error) || undefined}
          className="grid gap-2"
        >
          <legend className={`mb-2 ${FIELD_LABEL}`}>
            <bdi>{question.prompt}</bdi>
          </legend>
          {question.options.map((option) => (
            <label
              key={option}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control border border-field-line bg-field px-3.5 text-sm has-checked:border-brand has-focus-visible:outline-2 has-focus-visible:outline-focus"
            >
              <input
                type={question.single ? "radio" : "checkbox"}
                name={`${id}-choice`}
                checked={Array.isArray(field.value) && field.value.includes(option)}
                onChange={() => {
                  field.onChange(toggleChoice(question, field.value, option));
                  form.clearErrors(name);
                }}
                onBlur={field.onBlur}
                className="size-4 accent-brand"
              />
              <bdi>{option}</bdi>
            </label>
          ))}
          {message && (
            <p
              id={messageId}
              role={error ? "alert" : undefined}
              className={error ? "text-[13px] text-danger" : "text-xs text-ink-muted"}
            >
              {message}
            </p>
          )}
        </fieldset>
      )}
    />
  );
}
