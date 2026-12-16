import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import type { Invitation } from "@cpsdesk/contracts";
import { useAgencyName } from "@/shared/agency/agency-context";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { BackToSignIn } from "../layout/auth-links";
import { AuthLayout, FormStatus } from "../layout/auth-layout";
import { newPasswordForm } from "../fields";
import { NewPasswordFields } from "../password/new-password-fields";
import { linkFailureKey } from "../password/reset-password-page";
import { useAcceptInvitation } from "../use-session";
import { useLinkToken } from "../use-link-token";
import { authApi } from "@/features/auth/auth-api";

/** The original portal's "Join your team" page, for staff and clients alike. */
export function AcceptInvitationPage() {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  const token = useLinkToken();
  const invitation = useQuery({
    queryKey: ["invitation", token],
    queryFn: () => authApi.checkInvitation(token!),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  });
  const title = t("auth.joinTitle", { agency: agencyName });
  const footer = <BackToSignIn />;

  if (!token)
    return (
      <AuthLayout
        title={title}
        titleIncludesAgency
        lede={t("auth.linkIncomplete")}
        footer={footer}
      />
    );
  if (invitation.isPending)
    return (
      <AuthLayout
        title={title}
        titleIncludesAgency
        lede={t("auth.checkingInvitation")}
        footer={footer}
      />
    );
  if (invitation.isError)
    return (
      <AuthLayout
        title={title}
        titleIncludesAgency
        lede={t(invitationFailureKey(invitation.error))}
        footer={footer}
      />
    );
  return <AcceptForm token={token} invitation={invitation.data} title={title} footer={footer} />;
}

const acceptForm = newPasswordForm.and(
  z.object({ name: z.string().trim().min(1, "auth.nameRequired").max(150, "auth.nameTooLong") }),
);
type AcceptForm = z.infer<typeof acceptForm>;

function AcceptForm({
  token,
  invitation,
  title,
  footer,
}: {
  token: string;
  invitation: Invitation;
  title: string;
  footer: React.ReactNode;
}) {
  const { t } = useTranslation();
  const agencyName = useAgencyName();
  const navigate = useNavigate();
  const accept = useAcceptInvitation();
  const form = useForm<AcceptForm>({
    resolver: zodResolver(acceptForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { name: invitation.name, password: "", confirm: "" },
  });
  const { errors } = form.formState;
  const submit = form.handleSubmit(({ name, password }) =>
    accept.mutate(
      { token, name, password },
      { onSuccess: () => void navigate({ to: "/", replace: true }) },
    ),
  );
  const lede = invitation.invitedBy
    ? t("auth.invitedBy", { person: invitation.invitedBy, agency: agencyName })
    : t("auth.invited", { agency: agencyName });

  return (
    <AuthLayout title={title} titleIncludesAgency lede={lede} footer={footer}>
      <form onSubmit={submit} noValidate className="space-y-4.5">
        <FormField label={t("auth.email")}>
          {({ id }) => (
            <Input id={id} size="lg" type="email" dir="ltr" readOnly value={invitation.email} />
          )}
        </FormField>
        <FormField label={t("auth.yourName")} error={errors.name && t(errors.name.message!)}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              size="lg"
              autoComplete="name"
              dir="auto"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("name", { onChange: () => form.clearErrors("name") })}
            />
          )}
        </FormField>
        <NewPasswordFields form={form} />
        <Button type="submit" size="lg" className="w-full" aria-busy={accept.isPending}>
          {accept.isPending ? t("auth.settingUp") : t("auth.joinAction")}
        </Button>
        {accept.isError && (
          <FormStatus kind="error">{t(invitationFailureKey(accept.error))}</FormStatus>
        )}
      </form>
    </AuthLayout>
  );
}

function invitationFailureKey(error: Error): string {
  const key = linkFailureKey(error);
  return key === "auth.linkGone" ? "auth.invitationGone" : key;
}
