import { CONTRACT_LINE_MAX_LENGTH } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { OptionalTag } from "@/shared/ui/optional-tag";

interface PriceFieldProps {
  value: string;
  onChange: (price: string) => void;
}

/** What a contract that came as a PDF is worth. Its own text may not say it in one line. */
export function PriceField({ value, onChange }: PriceFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField label={t("contracts.value")} aside={<OptionalTag />}>
      {({ id }) => (
        <Input
          id={id}
          dir="auto"
          className="h-11"
          maxLength={CONTRACT_LINE_MAX_LENGTH}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FormField>
  );
}
