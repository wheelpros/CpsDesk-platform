import { DEMO_DAYS_MAX } from "@cpsdesk/contracts";
import type { FieldError, UseFormRegisterReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";

interface DaysFieldProps {
  label: string;
  /** A line elsewhere in the form that explains the days. */
  noteId?: string;
  error?: FieldError;
  field: UseFormRegisterReturn;
}

export function DaysField({ label, noteId, error, field }: DaysFieldProps) {
  const { t } = useTranslation();
  return (
    <FormField label={label} error={error && t(error.message!, { longest: DEMO_DAYS_MAX })}>
      {({ id, describedBy, isInvalid }) => (
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          dir="ltr"
          min={1}
          max={DEMO_DAYS_MAX}
          aria-required
          aria-describedby={[describedBy, noteId].filter(Boolean).join(" ") || undefined}
          aria-invalid={isInvalid || undefined}
          {...field}
        />
      )}
    </FormField>
  );
}
