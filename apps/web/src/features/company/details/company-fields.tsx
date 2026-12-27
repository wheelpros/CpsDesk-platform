import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { COMPANY_NAME_MAX_LENGTH, DESCRIPTION_MAX_LENGTH } from "@cpsdesk/contracts";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { LegalNameHelp } from "./legal-name-help";
import type { CompanyValues } from "./company-values";

/** Both the account owner and staff edit the same company record. */
export function CompanyFields({
  form,
  staff = false,
}: {
  form: UseFormReturn<CompanyValues>;
  staff?: boolean;
}) {
  const { t } = useTranslation();
  const { errors } = form.formState;
  const errorOf = (name: keyof CompanyValues) => errors[name] && t(errors[name].message!);
  const field = (name: keyof CompanyValues) =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  return (
    <div className="grid gap-x-7 gap-y-4.5 tablet:grid-cols-2">
      <FormField label={t("companySettings.company.name")} error={errorOf("name")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            autoComplete="organization"
            maxLength={COMPANY_NAME_MAX_LENGTH}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("name")}
          />
        )}
      </FormField>
      <FormField
        label={t("companySettings.company.legalName")}
        labelHelp={<LegalNameHelp />}
        error={errorOf("legalName")}
      >
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            maxLength={COMPANY_NAME_MAX_LENGTH}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("legalName")}
          />
        )}
      </FormField>
      <FormField label={t("clientProfile.details.phone")} error={errorOf("phone")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            type="tel"
            dir="ltr"
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("phone")}
          />
        )}
      </FormField>
      <FormField
        label={t("clientProfile.details.whatsapp")}
        error={errorOf("whatsapp")}
        help={t("clientProfile.edit.whatsappHint")}
      >
        {({ id, describedBy, placeholder, isInvalid }) => (
          <Input
            id={id}
            type="tel"
            dir="ltr"
            placeholder={placeholder}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("whatsapp")}
          />
        )}
      </FormField>
      <div className="tablet:col-span-2">
        <FormField
          label={t("clientProfile.details.website")}
          error={errorOf("website")}
          help={t("clientProfile.edit.websiteHint")}
        >
          {({ id, describedBy, placeholder, isInvalid }) => (
            <Input
              id={id}
              dir="ltr"
              inputMode="url"
              placeholder={placeholder}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("website")}
            />
          )}
        </FormField>
      </div>
      <div className="tablet:col-span-2">
        <FormField
          label={t(staff ? "clientProfile.details.about" : "companySettings.company.description")}
          aside={
            <span dir="ltr" className="text-xs text-ink-muted">
              {form.watch("description").length} / {DESCRIPTION_MAX_LENGTH}
            </span>
          }
          error={errorOf("description")}
        >
          {({ id, describedBy, isInvalid }) => (
            <Textarea
              id={id}
              dir="auto"
              maxLength={DESCRIPTION_MAX_LENGTH}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("description")}
            />
          )}
        </FormField>
      </div>
    </div>
  );
}
