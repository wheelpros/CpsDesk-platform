import { CONTRACT_TEMPLATE_NAME_MAX_LENGTH } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";

interface TemplateNameFieldProps {
  value: string;
  onChange: (name: string) => void;
  isMissing: boolean;
}

export function TemplateNameField({ value, onChange, isMissing }: TemplateNameFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField
      label={t("contracts.templates.name")}
      error={isMissing ? t("contracts.form.writeThis") : undefined}
    >
      {({ id, describedBy, isInvalid }) => (
        <Input
          id={id}
          dir="auto"
          className="h-11"
          maxLength={CONTRACT_TEMPLATE_NAME_MAX_LENGTH}
          aria-required
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FormField>
  );
}
