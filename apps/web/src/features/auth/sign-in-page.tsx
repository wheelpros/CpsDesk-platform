import { zodResolver } from "@hookform/resolvers/zod";
import { Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { useAgency } from "@/app/agency-context";
import { ApiRequestError } from "@/shared/lib/api";
import { Button } from "@/shared/ui/button";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { LanguageSwitch } from "@/app/language-switch";
import { useCurrentUser, useSignIn } from "./use-session";

const signInForm = z.object({
  email: z.string().trim().min(1, "auth.emailRequired").pipe(z.email("auth.emailInvalid")),
  password: z.string().min(1, "auth.passwordRequired"),
});
type SignInForm = z.infer<typeof signInForm>;

/** Only same-app paths, so a crafted link can't send people to another site after sign-in. */
export function safeRedirect(target: unknown): string {
  // One leading slash, not followed by another slash or a backslash (browsers read "/\" as "//").
  return typeof target === "string" && /^\/(?![/\\])/.test(target) ? target : "/";
}

export function SignInPage() {
  const { t, i18n } = useTranslation();
  const agency = useAgency();
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const { redirect } = useSearch({ from: "/sign-in" });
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
  const agencyName = i18n.language === "ar" ? (agency.nameAr ?? agency.name) : agency.name;
  const failure = signIn.error && signInFailureKey(signIn.error);

  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-canvas">
      <header className="flex justify-end p-4">
        <LanguageSwitch />
      </header>
      <main className="flex items-start justify-center px-4 pt-[12vh]">
        <div className="w-full max-w-sm">
          <p className="text-sm text-ink-muted">{agencyName}</p>
          <h1 className="mt-1 text-2xl font-semibold">{t("auth.title")}</h1>

          <form onSubmit={submit} noValidate className="mt-8 space-y-4">
            {failure && (
              <p
                role="alert"
                className="rounded-control border border-danger/40 bg-danger/10 p-3 text-sm text-danger"
              >
                {t(failure)}
              </p>
            )}
            <FormField label={t("auth.email")} error={errors.email && t(errors.email.message!)}>
              {({ id, describedBy, isInvalid }) => (
                <Input
                  id={id}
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
              error={errors.password && t(errors.password.message!)}
            >
              {({ id, describedBy, isInvalid }) => (
                <Input
                  id={id}
                  type="password"
                  autoComplete="current-password"
                  dir="ltr"
                  required
                  aria-describedby={describedBy}
                  aria-invalid={isInvalid || undefined}
                  {...form.register("password", { onChange: () => form.clearErrors("password") })}
                />
              )}
            </FormField>
            <Button type="submit" className="w-full" aria-busy={signIn.isPending}>
              {signIn.isPending ? t("auth.signingIn") : t("auth.signIn")}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}

function signInFailureKey(error: Error): string {
  if (!(error instanceof ApiRequestError)) return "errors.network";
  if (error.status === 401) return "auth.wrongCredentials";
  if (error.status === 429) return "auth.tooManyAttempts";
  return "errors.saveFailed";
}

export function RequireSignIn({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { user, isError } = useCurrentUser();
  if (isError)
    return (
      <p role="alert" className="p-6 text-danger">
        {t("errors.loadFailed")}
      </p>
    );
  if (user === undefined) return <p className="p-6 text-ink-muted">{t("loading")}</p>;
  if (user === null) {
    const here = window.location.pathname + window.location.search;
    return (
      <Navigate to="/sign-in" search={{ redirect: here === "/" ? undefined : here }} replace />
    );
  }
  return children;
}
