import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { DESCRIPTION_MAX_LENGTH, websiteSchema, type MyProfile } from "@cpsdesk/contracts";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { FixedField } from "../fixed-field";
import { SaveRow } from "../save-row";
import { useSaveProfile } from "../use-save-profile";

const companyForm = z.object({
  website: z
    .string()
    .refine((v) => websiteSchema.safeParse(v).success, "clientProfile.edit.websiteInvalid"),
  description: z.string().max(DESCRIPTION_MAX_LENGTH, "profile.details.tooLong"),
});
type CompanyForm = z.infer<typeof companyForm>;

const valuesOf = (company: MyProfile["company"]): CompanyForm => ({
  website: company?.website ?? "",
  description: company?.description ?? "",
});

interface CompanyFormProps {
  profile: MyProfile;
  company: NonNullable<MyProfile["company"]>;
}

/** The owner changes the website and description. The company's name stays with the agency. */
export function CompanyForm({ profile, company }: CompanyFormProps) {
  const { t } = useTranslation();
  const form = useForm<CompanyForm>({
    resolver: zodResolver(companyForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: valuesOf(company),
  });
  const save = useSaveProfile((saved) => form.reset(valuesOf(saved.company)));
  const { errors, isDirty } = form.formState;
  const errorOf = (name: keyof CompanyForm) => errors[name] && t(errors[name].message!);
  const field = (name: keyof CompanyForm) =>
    form.register(name, { onChange: () => form.clearErrors(name) });
  // The API takes the person's details with every save, so they go back as last saved.
  const { name, phone, whatsapp } = profile;
  const submit = form.handleSubmit((values) =>
    save.mutate({ name, phone, whatsapp, company: values }),
  );

  function undo() {
    form.reset();
    save.reset();
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="grid gap-x-7 gap-y-4.5 px-4 py-5 tablet:grid-cols-2 tablet:px-6"
    >
      <FixedField label={t("profile.company.name")} hint={t("profile.company.nameFixed")}>
        <bdi>{company.name}</bdi>
      </FixedField>
      <FormField label={t("clientProfile.details.website")} error={errorOf("website")}>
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
        <FormField label={t("profile.company.description")} error={errorOf("description")}>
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
      <SaveRow isDirty={isDirty} isPending={save.isPending} error={save.error} onUndo={undo} />
    </form>
  );
}
