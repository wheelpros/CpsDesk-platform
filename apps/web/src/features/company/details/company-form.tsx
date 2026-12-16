import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { DESCRIPTION_MAX_LENGTH } from "@cpsdesk/contracts";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { SettingGroup } from "@/shared/ui/settings/setting-group";
import { Textarea } from "@/shared/ui/textarea";
import type { CompanyValues } from "./company-values";

interface CompanyFormProps {
  form: UseFormReturn<CompanyValues>;
  onSubmit: () => void;
}

/** The company's name, website and description. */
export function CompanyForm({ form, onSubmit }: CompanyFormProps) {
  const { t } = useTranslation();
  const { errors } = form.formState;
  const errorOf = (name: keyof CompanyValues) => errors[name] && t(errors[name].message!);
  const field = (name: keyof CompanyValues) =>
    form.register(name, { onChange: () => form.clearErrors(name) });
  const written = form.watch("description").length;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <SettingGroup
        title={t("companySettings.company.title")}
        hint={t("companySettings.company.hint")}
      >
        <div className="grid gap-5">
          <FormField label={t("companySettings.company.name")} error={errorOf("name")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="auto"
                autoComplete="organization"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("name")}
              />
            )}
          </FormField>
          <FormField label={t("clientProfile.details.website")} error={errorOf("website")}>
            {({ id, describedBy, isInvalid }) => (
              <Input
                id={id}
                dir="ltr"
                inputMode="url"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("website")}
              />
            )}
          </FormField>
          <FormField
            label={t("companySettings.company.description")}
            error={errorOf("description")}
            aside={
              <span dir="ltr" className="text-xs text-ink-muted">
                {written} / {DESCRIPTION_MAX_LENGTH}
              </span>
            }
          >
            {({ id, describedBy, isInvalid }) => (
              <Textarea
                id={id}
                dir="auto"
                maxLength={DESCRIPTION_MAX_LENGTH}
                className="min-h-30"
                aria-describedby={describedBy}
                aria-invalid={isInvalid || undefined}
                {...field("description")}
              />
            )}
          </FormField>
        </div>
      </SettingGroup>
    </form>
  );
}
