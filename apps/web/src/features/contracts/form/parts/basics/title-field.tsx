import { CONTRACT_TITLE_MAX_LENGTH } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";

interface TitleFieldProps {
  value: string;
  onChange: (title: string) => void;
  isMissing: boolean;
}

export function TitleField({ value, onChange, isMissing }: TitleFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField
      label={t("contracts.title")}
      help={t("contracts.hints.title")}
      error={isMissing ? t("contracts.form.writeThis") : undefined}
    >
      {({ id, describedBy, isInvalid, placeholder }) => (
        <Input
          id={id}
          dir="auto"
          className="h-11"
          maxLength={CONTRACT_TITLE_MAX_LENGTH}
          placeholder={placeholder}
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
