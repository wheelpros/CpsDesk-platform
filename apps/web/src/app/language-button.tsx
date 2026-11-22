import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { applyLocale } from "./i18n";

/**
 * Always on screen in the app: one tap switches to the other language, named
 * in that language ("عربي" in English, "EN" in Arabic) so the people who need
 * it can read it.
 */
export function LanguageButton({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const otherLocale = i18n.language === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      lang={otherLocale}
      aria-label={t("shell.languageName")}
      title={t("shell.languageName")}
      onClick={() => void applyLocale(otherLocale, true)}
      className={cn(
        "h-8 min-w-10 shrink-0 rounded-[9px] border border-line bg-surface px-2.5 text-[13px] font-bold text-ink hover:bg-nav-hover",
        className,
      )}
    >
      {t("shell.languageShort")}
    </button>
  );
}
