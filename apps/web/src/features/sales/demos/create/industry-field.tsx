import { INDUSTRIES, SAMPLE_BY_INDUSTRY } from "@cpsdesk/contracts";
import { Building2 } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { FormField } from "@/shared/ui/form-field";
import type { DemoForm } from "./demo-form";

/** The visitor's industry, which decides the sample data in their demo. */
export function IndustryField({ form }: { form: UseFormReturn<DemoForm> }) {
  const { t } = useTranslation();
  const error = form.formState.errors.industry;
  const options = INDUSTRIES.map((value) => ({
    value,
    label: t(`sales.industries.${value}`),
    icon: Building2,
  }));
  return (
    <Controller
      control={form.control}
      name="industry"
      render={({ field }) => {
        const sample = field.value && t(`sales.samples.${SAMPLE_BY_INDUSTRY[field.value]}`);
        return (
          <FormField
            label={t("sales.demos.form.industry")}
            hint={sample && t("sales.demos.form.sample", { sample })}
            error={error && t(error.message!)}
          >
            {({ id, describedBy, isInvalid }) => (
              <Combobox
                id={id}
                label={t("sales.demos.form.industry")}
                placeholder={
                  field.value
                    ? t(`sales.industries.${field.value}`)
                    : t("sales.demos.form.chooseIndustry")
                }
                searchPlaceholder={t("sales.demos.form.searchIndustry")}
                emptyText={t("sales.demos.form.noIndustry")}
                options={options}
                onSelect={({ value }) => {
                  field.onChange(value);
                  form.clearErrors("industry");
                }}
                describedBy={describedBy}
                invalid={isInvalid}
                required
                className={field.value && "text-ink"}
              />
            )}
          </FormField>
        );
      }}
    />
  );
}
