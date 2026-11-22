import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import type { Locale } from "@cpsdesk/contracts";
import { useAgencyName } from "@/app/agency-context";
import { api, ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { BackToSignIn } from "./auth-links";
import { AuthLayout, FormStatus } from "./auth-layout";
import { AuthTabs } from "./auth-tabs";
import { emailField, PASSWORD_MIN_LENGTH } from "./fields";

const signUpForm = z.object({
  name: z.string().trim().min(1, "auth.nameRequired").max(150, "auth.nameTooLong"),
  email: emailField,
  company: z.string().trim().min(1, "auth.companyRequired").max(150, "auth.nameTooLong"),
  password: z
    .string()
    .min(1, "auth.newPasswordRequired")
    .min(PASSWORD_MIN_LENGTH, "auth.passwordTooShort")
    .max(200, "auth.passwordTooLong"),
});
type SignUpForm = z.infer<typeof signUpForm>;

/** The original portal's Register tab: a client asks for an account, staff approve it. */
export function SignUpPage() {
  const { t, i18n } = useTranslation();
  const agencyName = useAgencyName();
  const send = useMutation({ mutationFn: api.signUp });
  const form = useForm<SignUpForm>({
    resolver: zodResolver(signUpForm),
    mode: "onBlur",
    reValidateMode: "onBlur",
    defaultValues: { name: "", email: "", company: "", password: "" },
  });
  const { errors } = form.formState;
  const submit = form.handleSubmit((values) =>
    send.mutate({ ...values, locale: i18n.language as Locale }),
  );

  if (send.isSuccess)
    return (
      <AuthLayout
        tabs={<AuthTabs />}
        title={t("auth.requestSentTitle")}
        lede={t("auth.requestSent", { name: send.variables.name, agency: agencyName })}
        footer={<BackToSignIn />}
      />
    );

  const field = (name: keyof SignUpForm) => ({
    ...form.register(name, { onChange: () => form.clearErrors(name) }),
  });
  const errorOf = (name: keyof SignUpForm) =>
    errors[name] && t(errors[name].message!, { count: PASSWORD_MIN_LENGTH });

  return (
    <AuthLayout tabs={<AuthTabs />} title={t("auth.signUpTitle")} lede={t("auth.signUpLede")}>
      <form onSubmit={submit} noValidate className="space-y-4.5">
        <FormField label={t("auth.fullName")} error={errorOf("name")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              size="lg"
              autoComplete="name"
              dir="auto"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("name")}
            />
          )}
        </FormField>
        <FormField label={t("auth.workEmail")} error={errorOf("email")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              size="lg"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder={t("auth.emailPlaceholder")}
              dir="ltr"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("email")}
            />
          )}
        </FormField>
        <FormField label={t("auth.companyName")} error={errorOf("company")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              size="lg"
              autoComplete="organization"
              dir="auto"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("company")}
            />
          )}
        </FormField>
        <FormField
          label={t("auth.password")}
          hint={t("auth.passwordHint", { count: PASSWORD_MIN_LENGTH })}
          error={errorOf("password")}
        >
          {({ id, describedBy, isInvalid }) => (
            <PasswordInput
              id={id}
              size="lg"
              autoComplete="new-password"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("password")}
            />
          )}
        </FormField>
        <Button type="submit" size="lg" className="w-full" aria-busy={send.isPending}>
          {send.isPending ? t("auth.sendingRequest") : t("auth.signUpAction")}
        </Button>
        {send.isError && <FormStatus kind="error">{t(failureKey(send.error))}</FormStatus>}
      </form>
    </AuthLayout>
  );
}

function failureKey(error: Error): string {
  if (!(error instanceof ApiRequestError)) return "errors.network";
  if (error.status === 429) return "auth.tooManyAttempts";
  return "errors.saveFailed";
}
