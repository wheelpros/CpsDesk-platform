import { DEMO_BUSINESS_TYPES } from "@cpsdesk/contracts";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { DaysField } from "./days-field";
import type { NewLinkForm } from "./link-form-schema";

type Form = UseFormReturn<NewLinkForm>;

/** Who the demo is for, what it is about and how long it lasts. */
export function LinkFields({ form }: { form: Form }) {
  const { t } = useTranslation();
  return (
    <>
      <TextField form={form} name="visitorName" />
      <TextField form={form} name="company" help={t("settings.demoLinks.form.companyHelp")} />
      <TextField form={form} name="email" help={t("settings.demoLinks.form.emailHelp")} />
      <TypeField form={form} />
      <DaysField
        label={t("settings.demoLinks.form.days")}
        hint={t("settings.demoLinks.form.daysHint")}
        error={form.formState.errors.days}
        field={form.register("days", { valueAsNumber: true })}
      />
    </>
  );
}

interface TextFieldProps {
  form: Form;
  name: "visitorName" | "company" | "email";
  help?: string;
}

function TextField({ form, name, help }: TextFieldProps) {
  const { t } = useTranslation();
  const error = form.formState.errors[name];
  const isEmail = name === "email";
  return (
    <FormField
      label={t(`settings.demoLinks.form.${name}`)}
      help={help}
      error={error && t(error.message!)}
    >
      {({ id, describedBy, placeholder, isInvalid }) => (
        <Input
          id={id}
          type={isEmail ? "email" : "text"}
          dir={isEmail ? "ltr" : "auto"}
          autoComplete="off"
          aria-required
          placeholder={placeholder}
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...form.register(name, { onChange: () => form.clearErrors(name) })}
        />
      )}
    </FormField>
  );
}

function TypeField({ form }: { form: Form }) {
  const { t } = useTranslation();
  const error = form.formState.errors.businessType;
  return (
    <FormField label={t("settings.demoLinks.form.type")} error={error && t(error.message!)}>
      {({ id, describedBy, isInvalid }) => (
        <Controller
          control={form.control}
          name="businessType"
          render={({ field }) => (
            <Select
              value={field.value ?? ""}
              onValueChange={(value) => {
                field.onChange(value);
                form.clearErrors("businessType");
              }}
            >
              <SelectTrigger
                id={id}
                ref={field.ref}
                aria-required
                aria-invalid={isInvalid || undefined}
                aria-describedby={describedBy}
              >
                <SelectValue placeholder={t("settings.demoLinks.form.chooseType")} />
              </SelectTrigger>
              <SelectContent>
                {DEMO_BUSINESS_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {t(`settings.demoLinks.types.${type}`)}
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
