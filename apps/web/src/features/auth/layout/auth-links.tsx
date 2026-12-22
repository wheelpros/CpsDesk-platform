import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

const linkClass = "text-brand hover:underline";

export function BackToSignIn() {
  const { t } = useTranslation();
  return (
    <Link to="/sign-in" className={linkClass}>
      {t("auth.backToSignIn")}
    </Link>
  );
}

export function RequestNewLink() {
  const { t } = useTranslation();
  return (
    <Link to="/forgot-password" className={linkClass}>
      {t("auth.requestNewLink")}
    </Link>
  );
}

/** Sits on the password label's row. Takes the email typed so far along to the next page. */
export function ForgotPasswordLink({ typedEmail }: { typedEmail: () => string }) {
  const { t } = useTranslation();
  return (
    <Link
      to="/forgot-password"
      state={() => ({ email: typedEmail() })}
      className="text-xs font-bold text-brand hover:underline"
    >
      {t("auth.forgotPassword")}
    </Link>
  );
}
