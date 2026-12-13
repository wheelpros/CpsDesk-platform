import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CompanyDetails } from "@cpsdesk/contracts";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AGENCY_KEY } from "@/shared/agency/agency-context";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { companyApi, companyQuery } from "./company-api";
import { companyForm, companyFormValues, type CompanyForm } from "./company-form-schema";
import { CompanyTextField, TEXT_FIELDS } from "./company-text-field";
import { LanguageField } from "./language-field";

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
