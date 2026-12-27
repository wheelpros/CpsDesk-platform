import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { safeRedirect } from "@cpsdesk/contracts";
import { GoogleMark } from "./google-mark";
import { GoogleOption } from "./google-option";

/** For signing in and asking for an account alike: the API tells which one a person needs. */
export function GoogleSignIn({ redirect }: { redirect?: string }) {
  const { t } = useTranslation();
  return (
    <GoogleOption>
      <Button asChild variant="secondary" size="lg" className="w-full font-bold">
        <a href={googleStartUrl(redirect)}>
          <GoogleMark />
          {t("auth.continueWithGoogle")}
        </a>
      </Button>
    </GoogleOption>
  );
}

/** Leaves the app for Google; the API brings the person back to `redirect` afterwards. */
function googleStartUrl(redirect: string | undefined): string {
  const target = safeRedirect(redirect);
  return target === "/"
    ? "/api/auth/google/start"
    : `/api/auth/google/start?redirect=${encodeURIComponent(target)}`;
}
