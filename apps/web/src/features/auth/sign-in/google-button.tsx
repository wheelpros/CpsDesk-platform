import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";
import { Button } from "@/shared/ui/button";
import { safeRedirect } from "@cpsdesk/contracts";

/** "or", then Continue with Google, when the agency offers it. */
export function GoogleSignIn({ redirect }: { redirect: string | undefined }) {
  const { t } = useTranslation();
  const agency = useAgency();
  if (!agency.signInMethods.includes("google")) return null;
  return (
    <>
      <p className="my-6 flex items-center gap-3 text-sm text-ink-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t("auth.or")}
      </p>
      <Button asChild variant="secondary" size="lg" className="w-full font-bold">
        <a href={googleStartUrl(redirect)}>
          <GoogleMark />
          {t("auth.continueWithGoogle")}
        </a>
      </Button>
    </>
  );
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
