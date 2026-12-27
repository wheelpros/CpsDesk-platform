import type { UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import type { CompanyForm } from "./company-form-schema";

type TextField = Exclude<keyof CompanyForm, "defaultLocale">;

interface TextFieldSpec {
  name: TextField;
  /** Latin-only values type left to right; names follow what is typed. */
  dir: "auto" | "ltr";
  type?: "email" | "tel";
  inputMode?: "url";
  hint?: boolean;
}

export const TEXT_FIELDS: readonly TextFieldSpec[] = [
  { name: "name", dir: "auto" },
  { name: "nameAr", dir: "auto", hint: true },
  { name: "legalName", dir: "auto", hint: true },
  { name: "websiteUrl", dir: "ltr", inputMode: "url" },
  { name: "supportEmail", dir: "ltr", type: "email", hint: true },
  { name: "supportWhatsapp", dir: "ltr", type: "tel", hint: true },
];

export interface FieldProps {
  form: UseFormReturn<CompanyForm>;
}

export function CompanyTextField({ form, spec }: FieldProps & { spec: TextFieldSpec }) {
  const { t } = useTranslation();
  const error = form.formState.errors[spec.name];
  return (
    <FormField
      label={t(`settings.company.fields.${spec.name}`)}
      error={error && t(error.message!)}
      help={spec.hint ? t(`settings.company.hints.${spec.name}`) : undefined}
    >
      {({ id, describedBy, placeholder, isInvalid }) => (
        <Input
          id={id}
          dir={spec.dir}
          type={spec.type}
          inputMode={spec.inputMode}
          placeholder={placeholder}
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...form.register(spec.name, { onChange: () => form.clearErrors(spec.name) })}
        />
      )}
    </FormField>
  );
}
