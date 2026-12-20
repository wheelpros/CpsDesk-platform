import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { ClientProfile } from "@cpsdesk/contracts";
import { CompanyFields } from "@/features/company/details/company-fields";
import {
  companyForm,
  companyValues,
  type CompanyValues,
} from "@/features/company/details/company-values";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/sonner";
import { clientsApi } from "../../clients-api";
import { useClientMutation } from "../use-client-mutation";

interface DetailsFormProps {
  client: ClientProfile;
  onDone: () => void;
}

export function DetailsForm({ client, onDone }: DetailsFormProps) {
  const { t } = useTranslation();
  const form = useForm<CompanyValues>({
    resolver: zodResolver(companyForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: companyValues(client),
  });
  const save = useClientMutation(
    ({ name, ...values }: CompanyValues) =>
      clientsApi.updateDetails(client.id, { company: name, ...values }),
    () => {
      toast.success(t("clientProfile.edit.saved"));
      onDone();
    },
  );
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      className="grid gap-y-4.5 px-4 py-5 tablet:px-6"
    >
      <CompanyFields form={form} staff />
      <div className="flex flex-wrap items-center gap-2.5">
        <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
          {t("clientProfile.edit.save")}
        </Button>
        <Button type="button" variant="soft" onClick={onDone}>
          {t("shared.cancel")}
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
