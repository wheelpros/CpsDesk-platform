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
  const { redirect, error } = useSearch({ from: "/sign-in" });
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
  const failure = signIn.error
    ? signInFailureKey(signIn.error)
    : error === "google" && "auth.googleFailed";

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

          {agency.signInMethods.includes("google") && (
            <>
              <p className="my-6 flex items-center gap-3 text-sm text-ink-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
                {t("auth.or")}
              </p>
              <Button asChild variant="secondary" className="w-full">
                <a href={googleStartUrl(redirect)}>
                  <GoogleMark />
                  {t("auth.continueWithGoogle")}
                </a>
              </Button>
            </>
          )}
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

/** Leaves the app for Google; the API brings the person back to `redirect` afterwards. */
function googleStartUrl(redirect: string | undefined): string {
  const target = safeRedirect(redirect);
  return target === "/"
    ? "/api/auth/google/start"
    : `/api/auth/google/start?redirect=${encodeURIComponent(target)}`;
}

/** Google's four-colour G, as its brand guidelines ask for on sign-in buttons. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-4">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.1 5.5c4.2-3.9 7.2-9.6 7.2-17z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.2z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.1-5.5c-2 1.4-4.6 2.3-8.8 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.2C6.6 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}
