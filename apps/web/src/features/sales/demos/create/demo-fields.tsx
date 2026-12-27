import { DEMO_BUSINESS_TYPES } from "@cpsdesk/contracts";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { DaysField } from "./days-field";
import type { DemoForm } from "./demo-form";

type Form = UseFormReturn<DemoForm>;

/** Who the demo is for, what it is about and how long it lasts. */
export function DemoFields({ form }: { form: Form }) {
  const { t } = useTranslation();
  const daysNote = useId();
  return (
    <>
      <div className="grid gap-4 tablet:grid-cols-2">
        <TextField form={form} name="visitorName" />
        <TextField form={form} name="company" help={t("sales.demos.form.companyHelp")} />
      </div>
      <TextField form={form} name="email" help={t("sales.demos.form.emailHelp")} />
      <div className="grid gap-4 tablet:grid-cols-[1.6fr_1fr]">
        <TypeField form={form} />
        <DaysField
          label={t("sales.demos.form.days")}
          noteId={daysNote}
          error={form.formState.errors.days}
          field={form.register("days", { valueAsNumber: true })}
        />
      </div>
      <p id={daysNote} className="-mt-2 text-[13px] text-ink-muted">
        {t("sales.demos.form.daysNote")}
      </p>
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
    <FormField label={t(`sales.demos.form.${name}`)} help={help} error={error && t(error.message!)}>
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
    <FormField label={t("sales.demos.form.type")} error={error && t(error.message!)}>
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
                <SelectValue placeholder={t("sales.demos.form.chooseType")} />
              </SelectTrigger>
              <SelectContent>
                {DEMO_BUSINESS_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {t(`sales.types.${type}`)}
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
