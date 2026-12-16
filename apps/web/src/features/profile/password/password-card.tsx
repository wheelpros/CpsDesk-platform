import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { ChangePasswordDialog } from "./change-password-dialog";

/** Everyone's own password. A demo site's accounts are shared, so it isn't offered there. */
export function PasswordCard() {
  const { t } = useTranslation();
  const { demo } = useAgency();
  return (
    <Card aria-labelledby="profile-password">
      <CardHeader>
        <div>
          <CardTitle id="profile-password">{t("profile.password.title")}</CardTitle>
          <CardDescription>{t("profile.password.hint")}</CardDescription>
        </div>
      </CardHeader>
      <div className="px-4 py-5 tablet:px-6">
        {demo ? (
          <p className="text-sm text-ink-muted">{t("profile.password.demo")}</p>
        ) : (
          <ChangePasswordDialog />
        )}
      </div>
    </Card>
  );
}
