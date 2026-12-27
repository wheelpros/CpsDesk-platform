import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { COMPANY_NAME_MAX_LENGTH } from "@cpsdesk/contracts";
import { emailField } from "@/features/auth/fields";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";

export const inviteClientForm = z.object({
  company: z
    .string()
    .trim()
    .min(1, "clients.invite.companyRequired")
    .max(COMPANY_NAME_MAX_LENGTH, "clients.invite.tooLong"),
  ownerName: z
    .string()
    .trim()
    .min(1, "clients.invite.nameRequired")
    .max(150, "clients.invite.tooLong"),
  ownerEmail: emailField,
});
export type InviteClientForm = z.infer<typeof inviteClientForm>;

/** Company, owner and the owner's email: what inviting a client asks, wherever it starts. */
export function InviteClientFields({ form }: { form: UseFormReturn<InviteClientForm> }) {
  const { t } = useTranslation();
  const { errors } = form.formState;
  const errorOf = (name: keyof InviteClientForm) => errors[name] && t(errors[name].message!);
  const field = (name: keyof InviteClientForm) =>
    form.register(name, { onChange: () => form.clearErrors(name) });
  return (
    <>
      <FormField label={t("clients.invite.company")} error={errorOf("company")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            autoComplete="organization"
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("company")}
          />
        )}
      </FormField>
      <FormField label={t("clients.invite.ownerName")} error={errorOf("ownerName")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            autoComplete="name"
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("ownerName")}
          />
        )}
      </FormField>
      <FormField
        label={t("clients.invite.ownerEmail")}
        error={errorOf("ownerEmail")}
        help={t("clients.invite.emailHint")}
      >
        {({ id, describedBy, placeholder, isInvalid }) => (
          <Input
            id={id}
            type="email"
            dir="ltr"
            autoComplete="email"
            placeholder={placeholder}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("ownerEmail")}
          />
        )}
      </FormField>
    </>
  );
}
