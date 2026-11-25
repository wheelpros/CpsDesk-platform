import { zodResolver } from "@hookform/resolvers/zod";
import { isolate } from "@/shared/lib/bidi";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Building2, Lock, Mail, User } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import type { Locale } from "@cpsdesk/contracts";
import { useAgencyName } from "@/shared/agency/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { PasswordInput } from "@/shared/ui/password-input";
import { FormStatus, PlainAuthLayout, switchLinkClass } from "../layout/auth-layout";
import { cn } from "@/shared/lib/cn";
import { plainField, plainForm, plainSubmit } from "../plain-form";
import { emailField, PASSWORD_MIN_LENGTH } from "../fields";
import { authApi } from "@/features/auth/auth-api";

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
  const send = useMutation({ mutationFn: authApi.signUp });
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

  const switchPrompt = (
    <>
      {t("auth.haveAccount")}{" "}
      <Link to="/sign-in" className={switchLinkClass}>
        {t("auth.logIn")}
      </Link>
    </>
  );

  if (send.isSuccess)
    return (
      <PlainAuthLayout introAction={t("auth.register")} formFirst switchPrompt={switchPrompt}>
        <h1 className="text-2xl font-bold">{t("auth.requestSentTitle")}</h1>
        <p className="mt-2 text-sm leading-normal text-ink-muted">
          {t("auth.requestSent", { name: isolate(send.variables.name), agency: agencyName })}
        </p>
      </PlainAuthLayout>
    );

  const field = (name: keyof SignUpForm) => ({
    ...form.register(name, { onChange: () => form.clearErrors(name) }),
  });
  const errorOf = (name: keyof SignUpForm) =>
    errors[name] && t(errors[name].message!, { count: PASSWORD_MIN_LENGTH });

  return (
    <PlainAuthLayout
      title={t("auth.signUpTitle")}
      introAction={t("auth.register")}
      switchPrompt={switchPrompt}
      status={send.isError && <FormStatus kind="error">{t(failureKey(send.error))}</FormStatus>}
    >
      <form onSubmit={submit} noValidate className={cn(plainForm, "[&_label]:tracking-[0.4px]")}>
        <FormField label={t("auth.fullName")} error={errorOf("name")}>
          {({ id, describedBy, isInvalid }) => (
            <Input
              id={id}
              size="lg"
              icon={User}
              className={plainField}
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
              icon={Mail}
              className={plainField}
              type="email"
              autoComplete="email"
              inputMode="email"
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
              icon={Building2}
              className={plainField}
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
              icon={Lock}
              className={plainField}
              autoComplete="new-password"
              required
              aria-describedby={describedBy}
              aria-invalid={isInvalid || undefined}
              {...field("password")}
            />
          )}
        </FormField>
        <Button type="submit" size="lg" className={plainSubmit} aria-busy={send.isPending}>
          {send.isPending ? (
            t("auth.sendingRequest")
          ) : (
            <>
              {t("auth.signUpAction")}
              <ArrowRight aria-hidden className="size-4 rtl:rotate-180" />
            </>
          )}
        </Button>
      </form>
    </PlainAuthLayout>
  );
}

function failureKey(error: Error): string {
  if (!(error instanceof ApiRequestError)) return "errors.network";
  if (error.status === 429) return "auth.tooManyAttempts";
  return "errors.saveFailed";
}
