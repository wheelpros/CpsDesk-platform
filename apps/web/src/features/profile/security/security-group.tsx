import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";
import { SettingGroup } from "@/shared/ui/settings/setting-group";
import { ChangePasswordDialog } from "./change-password-dialog";

/** The email people sign in with, which stays with the agency, and their own password. */
export function SecurityGroup({ email }: { email: string }) {
  const { t } = useTranslation();
  const { demo } = useAgency();
  return (
    <SettingGroup title={t("profile.security.title")} hint={t("profile.security.hint")}>
      <div className="grid gap-5">
        <dl className="relative rounded-control bg-canvas py-3.5 ps-11 pe-4">
          <dt className="text-[13px] text-ink-muted">
            <Lock className="absolute start-4 top-4 size-4" aria-hidden />
            {t("profile.details.email")}
          </dt>
          <dd className="mt-0.5 text-start font-bold break-all">
            <span dir="ltr">{email}</span>
          </dd>
          <dd className="mt-1 text-[13px] text-ink-muted">{t("profile.details.emailFixed")}</dd>
        </dl>
        {/* A demo site's accounts are shared, so nobody changes their password there. */}
        {demo ? (
          <p className="text-sm text-ink-muted">{t("profile.password.demo")}</p>
        ) : (
          <div>
            <ChangePasswordDialog />
          </div>
        )}
      </div>
    </SettingGroup>
  );
}
