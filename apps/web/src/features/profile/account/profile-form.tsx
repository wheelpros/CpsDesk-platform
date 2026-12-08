import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import {
  DESCRIPTION_MAX_LENGTH,
  phoneSchema,
  websiteSchema,
  whatsappSchema,
  type MyProfile,
} from "@cpsdesk/contracts";
import { errorMessage } from "@/shared/lib/error-message";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { toast } from "@/shared/ui/sonner";
import { PROFILE, profileApi, TEAM } from "../profile-api";
import { ProfileCard } from "../profile-card";

const profileForm = z.object({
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
  website: z
    .string()
    .refine((v) => websiteSchema.safeParse(v).success, "clientProfile.edit.websiteInvalid"),
  description: z.string().max(DESCRIPTION_MAX_LENGTH, "profile.details.tooLong"),
});
type ProfileForm = z.infer<typeof profileForm>;

/**
 * Your details, and the company's under them. Everyone changes their own
 * name, phone and WhatsApp; only the owner the company's website and
 * description. Email and company name stay with the agency.
 */
export function ProfileForm({ profile }: { profile: MyProfile }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const company = profile.company;
  const owns = Boolean(company?.isOwner);
  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: {
      name: profile.name,
      phone: profile.phone ?? "",
      whatsapp: profile.whatsapp ?? "",
      website: company?.website ?? "",
      description: company?.description ?? "",
    },
  });
  const save = useMutation({
    mutationFn: ({ website, description, ...mine }: ProfileForm) =>
      profileApi.update({ ...mine, ...(owns && { company: { website, description } }) }),
    onSuccess: async (saved) => {
      toast.success(t("profile.details.saved"));
      queryClient.setQueryData(PROFILE, saved);
      await queryClient.invalidateQueries({ queryKey: TEAM });
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
  const { errors } = form.formState;
  const errorOf = (name: keyof ProfileForm) => errors[name] && t(errors[name].message!);
  const field = (name: keyof ProfileForm) =>
    form.register(name, { onChange: () => form.clearErrors(name) });

  return (
    <form noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))}>
      <ProfileCard title={t("profile.details.title")} hint={t("profile.details.hint")}>
        <div className="grid gap-x-7 gap-y-4.5 tablet:grid-cols-2">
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
          <FormField label={t("profile.details.email")} hint={t("profile.details.emailFixed")}>
            {({ id, describedBy }) => (
              <Input
                id={id}
                dir="ltr"
                value={profile.email}
                readOnly
                aria-describedby={describedBy}
              />
            )}
          </FormField>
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
        </div>
      </ProfileCard>

      {company && (
        <ProfileCard
          title={t("profile.company.title")}
          hint={t(owns ? "profile.company.hint" : "profile.company.ownerOnly")}
        >
          <div className="grid gap-x-7 gap-y-4.5 tablet:grid-cols-2">
            <FormField label={t("profile.company.name")} hint={t("profile.company.nameFixed")}>
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  dir="auto"
                  value={company.name}
                  readOnly
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
            <FormField label={t("clientProfile.details.website")} error={errorOf("website")}>
              {({ id, describedBy, isInvalid }) => (
                <Input
                  id={id}
                  dir="ltr"
                  inputMode="url"
                  readOnly={!owns}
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
                    readOnly={!owns}
                    maxLength={DESCRIPTION_MAX_LENGTH}
                    aria-describedby={describedBy}
                    aria-invalid={isInvalid || undefined}
                    {...field("description")}
                  />
                )}
              </FormField>
            </div>
          </div>
        </ProfileCard>
      )}

      <div className="mb-4.5 flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
          {t("profile.details.save")}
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
