import { zodResolver } from "@hookform/resolvers/zod";
import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { DemoDoor } from "@/features/demo/visitor/demo-closed";
import { useAgency } from "@/shared/agency/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { ForgotPasswordLink } from "../layout/auth-links";
import { FormStatus, PlainAuthLayout, switchLinkClass } from "../layout/auth-layout";
import { plainField, plainForm, plainSubmit } from "../plain-form";
import { emailField } from "../fields";
import { GoogleSignIn } from "../google/google-sign-in";
import { safeRedirect } from "@cpsdesk/contracts";
import { isConsentRedirect } from "./consent-redirect";
import { needsCode, useCurrentUser, useSignIn } from "../use-session";

const signInForm = z.object({
  email: emailField,
  password: z.string().min(1, "auth.passwordRequired"),
});
type SignInValues = z.infer<typeof signInForm>;

export function SignInPage() {
  const { demoCopy } = useAgency();
  return demoCopy ? <DemoDoor contactUrl={demoCopy.contactUrl} /> : <SignInForm />;
}

function SignInForm() {
  const { t } = useTranslation();
  const { signUpOpen } = useAgency();
  const { user } = useCurrentUser();
  const { redirect, error, notice } = useSearch({ from: "/sign-in" });
  const signIn = useSignIn();
  const navigate = useNavigate();
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInForm),
    // Errors appear when a field is left, and clear on the first keystroke that follows.
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;

  const target = safeRedirect(redirect);
  const resumeConsent = isConsentRedirect(target);
  if (user) return <Navigate to={target} reloadDocument={resumeConsent} replace />;

  const submit = form.handleSubmit((values) =>
    signIn.mutate(values, {
      onSuccess: (reply) => {
        if (needsCode(reply)) void navigate({ to: "/two-step", search: { redirect } });
      },
    }),
  );
  const failure = signIn.error
    ? signInFailureKey(signIn.error)
    : error === "google" && "auth.googleFailed";

  return (
    <PlainAuthLayout
      title={t("auth.logIn")}
      switchPrompt={
        signUpOpen && (
          <>
            {t("auth.newToPlatform")}{" "}
            <Link to="/sign-up" className={switchLinkClass}>
              {t("auth.signUpLink")}
            </Link>
          </>
        )
      }
      status={failure && <FormStatus kind="error">{t(failure)}</FormStatus>}
    >
      <form onSubmit={submit} noValidate className={plainForm}>
        {notice === "password-reset" && !failure && (
          <FormStatus kind="success">{t("auth.passwordWasReset")}</FormStatus>
        )}
        <FormField label={t("auth.emailAddress")} error={errors.email && t(errors.email.message!)}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              size="lg"
              icon={Mail}
              className={plainField}
              type="email"
              autoComplete="username"
              inputMode="email"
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
          aside={<ForgotPasswordLink typedEmail={() => form.getValues("email")} />}
          error={errors.password && t(errors.password.message!)}
        >
          {({ id, describedBy, isInvalid }) => (
            <PasswordInput
              id={id}
              size="lg"
              icon={Lock}
              className={plainField}
              autoComplete="current-password"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...form.register("password", { onChange: () => form.clearErrors("password") })}
            />
          )}
        </FormField>
        <Button type="submit" size="lg" className={plainSubmit} aria-busy={signIn.isPending}>
          {signIn.isPending ? (
            t("auth.signingIn")
          ) : (
            <>
              {t("auth.logIn")}
              <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
            </>
          )}
        </Button>
      </form>
      <GoogleSignIn redirect={redirect} />
    </PlainAuthLayout>
  );
}

function signInFailureKey(error: Error): string {
  if (!(error instanceof ApiRequestError)) return "errors.network";
  if (error.status === 401) return "auth.wrongCredentials";
  if (error.status === 429) return "auth.tooManyAttempts";
  return "errors.saveFailed";
}
