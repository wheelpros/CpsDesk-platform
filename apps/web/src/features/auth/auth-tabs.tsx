import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

const tabClass =
  "flex-1 rounded-nav px-2.5 py-3 text-center text-sm font-bold text-ink-muted hover:text-ink";

/** The original portal's Log In / Register switch: two links, the current one raised. */
export function AuthTabs() {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t("auth.accountOptions")}
      className="mb-6 flex rounded-control border border-line bg-canvas p-1"
    >
      <Link
        to="/sign-in"
        className={tabClass}
        activeProps={{ className: "bg-surface !text-ink shadow-sm", "aria-current": "page" }}
      >
        {t("auth.signIn")}
      </Link>
      <Link
        to="/sign-up"
        className={tabClass}
        activeProps={{ className: "bg-surface !text-ink shadow-sm", "aria-current": "page" }}
      >
        {t("auth.register")}
      </Link>
    </nav>
  );
}
