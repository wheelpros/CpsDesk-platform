import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { switchLinkClass } from "../layout/auth-layout";

/** "Already have an account? Log In" under the pages that ask for one. */
export function LogInPrompt() {
  const { t } = useTranslation();
  return (
    <>
      {t("auth.haveAccount")}{" "}
      <Link to="/sign-in" className={switchLinkClass}>
        {t("auth.logIn")}
      </Link>
    </>
  );
}
