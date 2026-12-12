import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CompanyDetails, Locale } from "@cpsdesk/contracts";
import { Controller, useForm, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AGENCY_KEY } from "@/shared/agency/agency-context";
import { errorMessage } from "@/shared/lib/error-message";
import { LANGUAGE_OPTIONS } from "@/shared/preferences/language-options";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "@/shared/ui/sonner";
import { companyApi, companyQuery } from "./company-api";
import { companyForm, companyFormValues, type CompanyForm } from "./company-form-schema";

type TextField = Exclude<keyof CompanyForm, "defaultLocale">;

interface TextFieldSpec {
  name: TextField;
  /** Latin-only values type left to right; names follow what is typed. */
  dir: "auto" | "ltr";
  type?: "email" | "tel";
  inputMode?: "url";
  hint?: boolean;
}

const TEXT_FIELDS: readonly TextFieldSpec[] = [
  { name: "name", dir: "auto" },
  { name: "nameAr", dir: "auto", hint: true },
  { name: "legalName", dir: "auto", hint: true },
  { name: "websiteUrl", dir: "ltr", inputMode: "url" },
  { name: "supportEmail", dir: "ltr", type: "email", hint: true },
  { name: "supportWhatsapp", dir: "ltr", type: "tel", hint: true },
];

export function CompanyForm({ saved }: { saved: CompanyDetails }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const form = useForm<CompanyForm>({
    resolver: zodResolver(companyForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: companyFormValues(saved),
  });
  const save = useMutation({
    mutationFn: companyApi.save,
    onSuccess: (next) => {
      toast.success(t("settings.company.saved"));
      queryClient.setQueryData(companyQuery.queryKey, next);
      form.reset(companyFormValues(next));
      void queryClient.invalidateQueries({ queryKey: AGENCY_KEY });
    },
  });

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      className="grid gap-x-7 gap-y-4.5 px-4 py-5 tablet:grid-cols-2 tablet:px-6"
    >
      {TEXT_FIELDS.map((spec) => (
        <CompanyTextField key={spec.name} form={form} spec={spec} />
      ))}
      <LanguageField form={form} />
      <div className="flex flex-wrap items-center gap-2.5 tablet:col-span-2">
        <Button
          type="submit"
          disabled={save.isPending || !form.formState.isDirty}
          aria-busy={save.isPending}
        >
          {t("settings.company.save")}
        </Button>
        {save.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {errorMessage(save.error, t)}
          </p>
        )}
      </div>
    </form>
  );
}

interface FieldProps {
  form: UseFormReturn<CompanyForm>;
}

function CompanyTextField({ form, spec }: FieldProps & { spec: TextFieldSpec }) {
  const { t } = useTranslation();
  const error = form.formState.errors[spec.name];
  return (
    <FormField
      label={t(`settings.company.fields.${spec.name}`)}
      error={error && t(error.message!)}
      hint={spec.hint ? t(`settings.company.hints.${spec.name}`) : undefined}
    >
      {({ id, describedBy, isInvalid }) => (
        <Input
          id={id}
          dir={spec.dir}
          type={spec.type}
          inputMode={spec.inputMode}
          aria-describedby={describedBy}
          aria-invalid={isInvalid || undefined}
          {...form.register(spec.name, { onChange: () => form.clearErrors(spec.name) })}
        />
      )}
    </FormField>
  );
}

function LanguageField({ form }: FieldProps) {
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
