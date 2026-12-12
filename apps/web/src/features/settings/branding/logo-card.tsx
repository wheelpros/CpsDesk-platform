import { LOGO_VARIANTS, type Branding } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { LogoSlot } from "./logo-slot";

export function LogoCard({ branding }: { branding: Branding }) {
  const { t } = useTranslation();
  return (
    <Card aria-labelledby="settings-logos">
      <CardHeader>
        <div>
          <CardTitle id="settings-logos">{t("settings.branding.logos.title")}</CardTitle>
          <CardDescription>{t("settings.branding.logos.description")}</CardDescription>
        </div>
      </CardHeader>
      <div className="grid gap-5 px-4 py-5 tablet:grid-cols-2 tablet:px-6">
        {LOGO_VARIANTS.map((variant) => (
          <LogoSlot
            key={variant}
            variant={variant}
            url={variant === "light" ? branding.logoUrl : branding.logoDarkUrl}
          />
        ))}
      </div>
    </Card>
  );
}
