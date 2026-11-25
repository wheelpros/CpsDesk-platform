import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { BackToSignIn, RequestNewLink } from "../layout/auth-links";
import { AuthLayout, FormStatus } from "../layout/auth-layout";
import { newPasswordForm, type NewPasswordForm } from "../fields";
import { NewPasswordFields } from "./new-password-fields";
import { useLinkToken } from "../use-link-token";
import { authApi } from "@/features/auth/auth-api";

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const token = useLinkToken();
  const link = useQuery({
    queryKey: ["password-reset", token],
    queryFn: () => authApi.checkPasswordReset(token!),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  });
  const footer = (
    <>
      <BackToSignIn />
      <RequestNewLink />
    </>
  );

  if (!token)
    return (
      <AuthLayout title={t("auth.resetTitle")} lede={t("auth.linkIncomplete")} footer={footer} />
    );
  if (link.isPending)
    return (
      <AuthLayout title={t("auth.resetTitle")} lede={t("auth.checkingLink")} footer={footer} />
    );
  if (link.isError)
    return (
      <AuthLayout
        title={t("auth.resetTitle")}
        lede={t(linkFailureKey(link.error))}
        footer={footer}
      />
    );
  return <ResetForm token={token} footer={footer} />;
}

function ResetForm({ token, footer }: { token: string; footer: React.ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const save = useMutation({ mutationFn: authApi.completePasswordReset });
  const form = useForm<NewPasswordForm>({
    resolver: zodResolver(newPasswordForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { password: "", confirm: "" },
  });
  const submit = form.handleSubmit(({ password }) =>
    save.mutate(
      { token, password },
      {
        onSuccess: () =>
          void navigate({ to: "/sign-in", search: { notice: "password-reset" }, replace: true }),
      },
    ),
  );

  return (
    <AuthLayout title={t("auth.resetTitle")} lede={t("auth.resetLede")} footer={footer}>
      <form onSubmit={submit} noValidate className="space-y-4.5">
        <NewPasswordFields form={form} />
        <Button type="submit" size="lg" className="w-full" aria-busy={save.isPending}>
          {save.isPending ? t("auth.saving") : t("auth.resetAction")}
        </Button>
        {save.isError && <FormStatus kind="error">{t(linkFailureKey(save.error))}</FormStatus>}
      </form>
    </AuthLayout>
  );
}

/** Shared by the reset and invitation pages. */
export function linkFailureKey(error: Error): string {
  if (!(error instanceof ApiRequestError)) return "errors.network";
  if (error.status === 410 || error.status === 400) return "auth.linkGone";
  if (error.status === 429) return "auth.tooManyAttempts";
  return "errors.saveFailed";
}
