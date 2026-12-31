import { CONTRACT_TYPES, type ContractType } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

interface TypeFieldProps {
  value: ContractType;
  onChange: (type: ContractType) => void;
}

export function TypeField({ value, onChange }: TypeFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField label={t("contracts.filters.type")}>
      {({ id }) => (
        <Select value={value} onValueChange={(next) => onChange(next as ContractType)}>
          <SelectTrigger id={id} className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONTRACT_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {t(`contracts.type.${type}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
