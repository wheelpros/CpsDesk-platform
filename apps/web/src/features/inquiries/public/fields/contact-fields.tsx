import { LEAD_NAME_MAX_LENGTH, type ContactRule } from "@cpsdesk/contracts";
import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { useErrorOf } from "@/shared/hooks/use-error-of";
import type { AskedForm, LeadFormValues } from "../model/lead-form-schema";

interface ContactFieldsProps {
  form: UseFormReturn<LeadFormValues>;
  asked: AskedForm;
}

/** The visitor's name, then their email and phone as the inquiry asks for them. */
export function ContactFields({ form, asked }: ContactFieldsProps) {
  const { t } = useTranslation();
  const errorOf = useErrorOf(form);
  const optional = (rule: ContactRule) =>
    rule === "optional" ? t("inquiries.answer.optional") : undefined;
  const contact = (name: "email" | "phone", rule: ContactRule) =>
    rule !== "off" && (
      <FormField label={t(`inquiries.answer.${name}`)} help={optional(rule)} error={errorOf(name)}>
        {({ id, describedBy, placeholder, isInvalid }) => (
          <Input
            id={id}
            dir="ltr"
            type={name === "email" ? "email" : "tel"}
            autoComplete={name === "email" ? "email" : "tel"}
            aria-required={rule === "required" || undefined}
            placeholder={placeholder}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register(name, { onChange: () => form.clearErrors(name) })}
          />
        )}
      </FormField>
    );

  return (
    <>
      <FormField label={t("inquiries.answer.name")} error={errorOf("name")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            autoComplete="name"
            maxLength={LEAD_NAME_MAX_LENGTH}
            aria-required
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...form.register("name", { onChange: () => form.clearErrors("name") })}
          />
        )}
      </FormField>
      {contact("email", asked.emailRule)}
      {contact("phone", asked.phoneRule)}
    </>
  );
}
