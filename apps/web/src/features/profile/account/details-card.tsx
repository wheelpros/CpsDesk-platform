import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { phoneSchema, whatsappSchema, type MyProfile } from "@cpsdesk/contracts";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { FixedField } from "../fixed-field";
import { SaveRow } from "../save-row";
import { useSaveProfile } from "../use-save-profile";

const detailsForm = z.object({
  name: z
    .string()
    .trim()
    .min(1, "profile.details.nameRequired")
    .max(150, "profile.details.tooLong"),
  phone: z
    .string()
    .refine((v) => phoneSchema.safeParse(v).success, "clientProfile.edit.phoneInvalid"),
  whatsapp: z
    .string()
    .refine((v) => whatsappSchema.safeParse(v).success, "clientProfile.edit.whatsappInvalid"),
});
type DetailsForm = z.infer<typeof detailsForm>;

const valuesOf = ({ name, phone, whatsapp }: MyProfile): DetailsForm => ({
  name,
  phone: phone ?? "",
  whatsapp: whatsapp ?? "",
});

/** Everyone changes their own name, phone and WhatsApp. The email stays with the agency. */
export function DetailsCard({ profile }: { profile: MyProfile }) {
  const { t } = useTranslation();
  const form = useForm<DetailsForm>({
    resolver: zodResolver(detailsForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: valuesOf(profile),
  });
  const save = useSaveProfile((saved) => form.reset(valuesOf(saved)));
  const { errors, isDirty } = form.formState;
  const errorOf = (name: keyof DetailsForm) => errors[name] && t(errors[name].message!);
  const field = (name: keyof DetailsForm) =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  function undo() {
    form.reset();
    save.reset();
  }

  return (
    <Card aria-labelledby="profile-details">
      <CardHeader>
        <div>
          <CardTitle id="profile-details">{t("profile.details.title")}</CardTitle>
          <CardDescription>{t("profile.details.hint")}</CardDescription>
        </div>
      </CardHeader>
      <form
        noValidate
        onSubmit={form.handleSubmit((values) => save.mutate(values))}
        className="grid gap-x-7 gap-y-4.5 px-4 py-5 tablet:grid-cols-2 tablet:px-6"
      >
        <FormField label={t("profile.details.name")} error={errorOf("name")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              dir="auto"
              autoComplete="name"
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("name")}
            />
          )}
        </FormField>
        <FixedField label={t("profile.details.email")} hint={t("profile.details.emailFixed")}>
          <span dir="ltr" className="break-all">
            {profile.email}
          </span>
        </FixedField>
        <FormField label={t("clientProfile.details.phone")} error={errorOf("phone")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              type="tel"
              dir="ltr"
              autoComplete="tel"
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("phone")}
            />
          )}
        </FormField>
        <FormField
          label={t("clientProfile.details.whatsapp")}
          error={errorOf("whatsapp")}
          hint={t("profile.details.whatsappHint")}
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
        <SaveRow isDirty={isDirty} isPending={save.isPending} error={save.error} onUndo={undo} />
      </form>
    </Card>
  );
}
