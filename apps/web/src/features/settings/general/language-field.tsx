import type { Locale } from "@cpsdesk/contracts";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { LANGUAGE_OPTIONS } from "@/shared/preferences/language-options";
import { FormField } from "@/shared/ui/form-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import type { FieldProps } from "./company-text-field";

export function LanguageField({ form }: FieldProps) {
  const { t } = useTranslation();
  return (
    <FormField
      label={t("settings.company.fields.defaultLocale")}
      hint={t("settings.company.hints.defaultLocale")}
    >
      {({ id, describedBy }) => (
        <Controller
          control={form.control}
          name="defaultLocale"
          render={({ field }) => (
            <Select value={field.value} onValueChange={(value) => field.onChange(value as Locale)}>
              <SelectTrigger id={id} aria-describedby={describedBy}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value} lang={option.value}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      )}
    </FormField>
  );
}
