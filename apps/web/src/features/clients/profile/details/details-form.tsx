import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import {
  COMPANY_NAME_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  phoneSchema,
  websiteSchema,
  whatsappSchema,
  type ClientProfile,
} from "@cpsdesk/contracts";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { toast } from "@/shared/ui/sonner";
import { clientsApi } from "../../clients-api";
import { useClientMutation } from "../use-client-mutation";

/* The same rules the API checks, with the reader's own messages. */
const detailsForm = z.object({
  company: z
    .string()
    .trim()
    .min(1, "clientProfile.edit.companyRequired")
    .max(COMPANY_NAME_MAX_LENGTH, "clientProfile.edit.tooLong"),
  phone: z
    .string()
    .refine((v) => phoneSchema.safeParse(v).success, "clientProfile.edit.phoneInvalid"),
  whatsapp: z
    .string()
    .refine((v) => whatsappSchema.safeParse(v).success, "clientProfile.edit.whatsappInvalid"),
  website: z
    .string()
    .refine((v) => websiteSchema.safeParse(v).success, "clientProfile.edit.websiteInvalid"),
  description: z.string().max(DESCRIPTION_MAX_LENGTH, "clientProfile.edit.tooLong"),
});
type DetailsForm = z.infer<typeof detailsForm>;

interface DetailsFormProps {
  client: ClientProfile;
  onDone: () => void;
}

/** Staff edit phone, WhatsApp, company, website and about. Name and email stay the client's own. */
export function DetailsForm({ client, onDone }: DetailsFormProps) {
  const { t } = useTranslation();
  const form = useForm<DetailsForm>({
    resolver: zodResolver(detailsForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: {
      company: client.name,
      phone: client.owner?.phone ?? "",
      whatsapp: client.owner?.whatsapp ?? "",
      website: client.website ?? "",
      description: client.description ?? "",
    },
  });
  const save = useClientMutation(
    (values: DetailsForm) => clientsApi.updateDetails(client.id, values),
    () => {
      toast.success(t("clientProfile.edit.saved"));
      onDone();
    },
  );
  const { errors } = form.formState;
  const errorOf = (name: keyof DetailsForm) => errors[name] && t(errors[name].message!);
  const field = (name: keyof DetailsForm) =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      className="grid gap-x-7 gap-y-4.5 px-4 py-5 tablet:grid-cols-2 tablet:px-6"
    >
      <FormField label={t("clientProfile.details.phone")} error={errorOf("phone")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            type="tel"
            dir="ltr"
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("phone")}
          />
        )}
      </FormField>
      <FormField
        label={t("clientProfile.details.whatsapp")}
        error={errorOf("whatsapp")}
        hint={t("clientProfile.edit.whatsappHint")}
      >
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            type="tel"
            dir="ltr"
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("whatsapp")}
          />
        )}
      </FormField>
      <FormField label={t("clientProfile.details.company")} error={errorOf("company")}>
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="auto"
            maxLength={COMPANY_NAME_MAX_LENGTH}
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("company")}
          />
        )}
      </FormField>
      <FormField
        label={t("clientProfile.details.website")}
        error={errorOf("website")}
        hint={t("clientProfile.edit.websiteHint")}
      >
        {({ id, describedBy, isInvalid }) => (
          <Input
            id={id}
            dir="ltr"
            inputMode="url"
            aria-describedby={describedBy}
            aria-invalid={isInvalid || undefined}
            {...field("website")}
          />
        )}
      </FormField>
      <div className="tablet:col-span-2">
        <FormField label={t("clientProfile.details.about")} error={errorOf("description")}>
          {({ id, describedBy, isInvalid }) => (
            <Textarea
              id={id}
              dir="auto"
              maxLength={DESCRIPTION_MAX_LENGTH}
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("description")}
            />
          )}
        </FormField>
      </div>
      <div className="flex flex-wrap items-center gap-2.5 tablet:col-span-2">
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
