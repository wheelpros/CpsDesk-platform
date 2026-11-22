import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { applyLocale } from "./i18n";

/** Names the other language in that language, so it reads right to the people who need it. */
export function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  const otherLocale = i18n.language === "ar" ? "en" : "ar";
  return (
    <Button
      variant="secondary"
      size="sm"
      lang={otherLocale}
      onClick={() => void applyLocale(otherLocale, true)}
    >
      {t("shell.language")}
    </Button>
  );
}
