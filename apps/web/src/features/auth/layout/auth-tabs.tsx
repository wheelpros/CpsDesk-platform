import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";

const tabClass =
  "flex-1 rounded-nav px-2.5 py-3.25 text-center text-[13px] leading-[1.15] font-bold text-tab-ink hover:text-ink";
const activeTab = {
  className: "bg-surface !text-brand shadow-tab",
  "aria-current": "page",
} as const;

/** The original portal's Log In / Register switch: two links, the current one raised. Gone where nobody can register. */
export function AuthTabs() {
  const { t } = useTranslation();
  const { signUpOpen } = useAgency();
  if (!signUpOpen) return null;
  return (
    <nav
      aria-label={t("auth.accountOptions")}
      className="mb-8 flex rounded-control bg-tab-track p-1"
    >
      <Link to="/sign-in" className={tabClass} activeProps={activeTab}>
        {t("auth.logIn")}
      </Link>
      <Link to="/sign-up" className={tabClass} activeProps={activeTab}>
        {t("auth.register")}
      </Link>
    </nav>
  );
}
