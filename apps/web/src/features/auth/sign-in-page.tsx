import { zodResolver } from "@hookform/resolvers/zod";
import { Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { ForgotPasswordLink } from "./auth-links";
import { AuthLayout, FormStatus } from "./auth-layout";
import { AuthTabs } from "./auth-tabs";
import { emailField } from "./fields";
import { GoogleSignIn } from "./google-button";
import { safeRedirect } from "./safe-redirect";
import { useCurrentUser, useSignIn } from "./use-session";

const signInForm = z.object({
  email: emailField,
  password: z.string().min(1, "auth.passwordRequired"),
});
type SignInForm = z.infer<typeof signInForm>;

export function SignInPage() {
  const { t } = useTranslation();
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const { redirect, error, notice } = useSearch({ from: "/sign-in" });
  const signIn = useSignIn();
  const form = useForm<SignInForm>({
    resolver: zodResolver(signInForm),
    // Errors appear when a field is left, and clear on the first keystroke that follows.
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;

  if (user) return <Navigate to={safeRedirect(redirect)} replace />;

  const submit = form.handleSubmit((values) =>
    signIn.mutate(values, {
      onSuccess: () => void navigate({ to: safeRedirect(redirect), replace: true }),
    }),
  );
  const failure = signIn.error
    ? signInFailureKey(signIn.error)
    : error === "google" && "auth.googleFailed";

  return (
    <AuthLayout tabs={<AuthTabs />} title={t("auth.title")}>
      <form onSubmit={submit} noValidate className="space-y-4.5">
        {notice === "password-reset" && !failure && (
          <FormStatus kind="success">{t("auth.passwordWasReset")}</FormStatus>
        )}
        <FormField label={t("auth.email")} error={errors.email && t(errors.email.message!)}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              size="lg"
              type="email"
              autoComplete="username"
              inputMode="email"
              placeholder={t("auth.emailPlaceholder")}
              dir="ltr"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("email", { onChange: () => form.clearErrors("email") })}
            />
          )}
        </FormField>
        <FormField
          label={t("auth.password")}
          aside={<ForgotPasswordLink />}
          error={errors.password && t(errors.password.message!)}
        >
          {({ id, describedBy, isInvalid }) => (
            <PasswordInput
              id={id}
              size="lg"
              autoComplete="current-password"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("password", { onChange: () => form.clearErrors("password") })}
            />
          )}
        </FormField>
        <Button type="submit" size="lg" className="w-full" aria-busy={signIn.isPending}>
          {signIn.isPending ? t("auth.signingIn") : t("auth.signIn")}
        </Button>
        {failure && <FormStatus kind="error">{t(failure)}</FormStatus>}
      </form>
      <GoogleSignIn redirect={redirect} />
    </AuthLayout>
  );
}

function signInFailureKey(error: Error): string {
  if (!(error instanceof ApiRequestError)) return "errors.network";
  if (error.status === 401) return "auth.wrongCredentials";
  if (error.status === 429) return "auth.tooManyAttempts";
  return "errors.saveFailed";
}
