import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import type { Locale } from "@cpsdesk/contracts";
import { cn } from "@/shared/lib/cn";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/shared/ui/dropdown-menu";
import { applyLocale } from "./i18n";
import { parseTheme, setTheme, useTheme, type Theme } from "./theme";

/*
 * Theme and language, together: as two rows at the top of the account menu in
 * the app, and as two compact switches in the corner of the signed-out pages.
 * A pick applies at once; in the menu it leaves the menu open.
 */

const THEME_OPTIONS: { value: Theme; icon: LucideIcon }[] = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Monitor },
];

/** Each language names itself, so the people who need it can read it. */
const LANGUAGE_OPTIONS: { value: Locale; label: string; name: string }[] = [
  { value: "en", label: "EN", name: "English" },
  { value: "ar", label: "عربي", name: "العربية" },
];

const trackClass = "inline-flex shrink-0 gap-0.5 rounded-lg bg-nav-hover p-0.5";
const optionClass =
  "grid h-7 min-w-8 place-items-center rounded-md px-2 text-xs font-bold text-ink-muted hover:text-ink [&_svg]:size-3.75";
const selectedClass = "bg-surface text-ink shadow-tab";
const menuOptionClass = cn(
  optionClass,
  "data-[highlighted]:text-ink data-[highlighted]:ring-2 data-[highlighted]:ring-focus data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-tab",
);
const rowClass = "flex items-center justify-between gap-2.5 px-2.5 py-1.5 text-[13px]";

function useLanguage(): [Locale, (locale: Locale) => void] {
  const { i18n } = useTranslation();
  const locale: Locale = i18n.language === "ar" ? "ar" : "en";
  return [locale, (next) => void applyLocale(next, true)];
}

const keepMenuOpen = (event: Event) => event.preventDefault();

/** The two rows at the top of the account menu. */
export function MenuPreferences() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [locale, setLocale] = useLanguage();
  const themeLabel = useId();
  const languageLabel = useId();

  return (
    <>
      <div className={rowClass}>
        <span id={themeLabel}>{t("preferences.theme")}</span>
        <DropdownMenuRadioGroup
          aria-labelledby={themeLabel}
          value={theme}
          onValueChange={(value) => setTheme(parseTheme(value))}
          className={trackClass}
        >
          {THEME_OPTIONS.map(({ value, icon: Icon }) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              aria-label={t(`preferences.${value}`)}
              title={t(`preferences.${value}`)}
              onSelect={keepMenuOpen}
              className={menuOptionClass}
            >
              <Icon aria-hidden />
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </div>
      <div className={rowClass}>
        <span id={languageLabel}>{t("preferences.language")}</span>
        <DropdownMenuRadioGroup
          aria-labelledby={languageLabel}
          value={locale}
          onValueChange={(value) => setLocale(value === "ar" ? "ar" : "en")}
          className={trackClass}
        >
          {LANGUAGE_OPTIONS.map(({ value, label, name }) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              lang={value}
              title={name}
              onSelect={keepMenuOpen}
              className={menuOptionClass}
            >
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </div>
    </>
  );
}

/** The same two switches for pages with no account menu (Log In, Register, password pages). */
export function CornerPreferences({ className }: { className?: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [locale, setLocale] = useLanguage();

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div role="group" aria-label={t("preferences.theme")} className={trackClass}>
        {THEME_OPTIONS.map(({ value, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={theme === value}
            aria-label={t(`preferences.${value}`)}
            title={t(`preferences.${value}`)}
            onClick={() => setTheme(value)}
            className={cn(optionClass, theme === value && selectedClass)}
          >
            <Icon aria-hidden />
          </button>
        ))}
      </div>
      <div role="group" aria-label={t("preferences.language")} className={trackClass}>
        {LANGUAGE_OPTIONS.map(({ value, label, name }) => (
          <button
            key={value}
            type="button"
            lang={value}
            aria-pressed={locale === value}
            title={name}
            onClick={() => setLocale(value)}
            className={cn(optionClass, locale === value && selectedClass)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
