import { DEMO_DAYS_MAX } from "@cpsdesk/contracts";
import type { FieldError, UseFormRegisterReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";

interface DaysFieldProps {
  label: string;
  hint?: string;
  error?: FieldError;
  field: UseFormRegisterReturn;
}

export function DaysField({ label, hint, error, field }: DaysFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField
      label={label}
      hint={hint}
      error={error && t(error.message!, { longest: DEMO_DAYS_MAX })}
    >
      {({ id, describedBy, isInvalid }) => (
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          dir="ltr"
          min={1}
          max={DEMO_DAYS_MAX}
          aria-required
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...field}
        />
      )}
    </FormField>
  );
}
