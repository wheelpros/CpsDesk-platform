import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useId, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import type { Locale } from "@cpsdesk/contracts";
import { cn } from "@/shared/lib/cn";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/shared/ui/dropdown-menu";
import { applyLocale } from "../i18n/i18n";
import { switchTheme, useTheme, type Theme } from "../theme/theme";
import { centreOf, runViewTransition } from "../theme/view-transition";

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

// Equal columns, so the pill (styles/motion.css `.segment-pill`) can glide by its own width.
const trackClass =
  "relative grid shrink-0 auto-cols-fr grid-flow-col gap-0.5 rounded-lg bg-nav-hover p-0.5";
const optionClass =
  "relative grid h-7 min-w-8 place-items-center rounded-md px-2 text-xs font-bold text-ink-muted transition-colors duration-200 hover:text-ink [&_svg]:size-3.75";
const menuOptionClass = cn(
  optionClass,
  "data-[highlighted]:text-ink data-[highlighted]:ring-2 data-[highlighted]:ring-focus data-[state=checked]:text-ink",
);
const rowClass = "flex items-center justify-between gap-2.5 px-2.5 py-1.5 text-[13px]";

function SelectedPill({ index, count }: { index: number; count: number }) {
  const style = { "--index": index, "--count": count } as CSSProperties;
  return (
    <span
      aria-hidden
      style={style}
      className="segment-pill pointer-events-none absolute inset-y-0.5 start-0.5 rounded-md bg-surface shadow-tab"
    />
  );
}

/** The last theme picked here, so only its icon turns, not the one already shown on open. */
function useThemePick(): [Theme | null, (theme: Theme, control: Element) => void] {
  const [picked, setPicked] = useState<Theme | null>(null);
  return [
    picked,
    (theme, control) => {
      setPicked(theme);
      switchTheme(theme, centreOf(control));
    },
  ];
}

function useLanguage(): [Locale, (locale: Locale) => void] {
  const { i18n } = useTranslation();
  const locale: Locale = i18n.language === "ar" ? "ar" : "en";
  const switchLanguage = (next: Locale) => {
    if (next === locale) return;
    runViewTransition(
      async () => {
        await applyLocale(next, true);
        // Let React commit the new language before the browser takes the new snapshot.
        await new Promise((resolve) => setTimeout(resolve, 0));
      },
      { kind: "language" },
    );
  };
  return [locale, switchLanguage];
}

const indexOfTheme = (theme: Theme) => THEME_OPTIONS.findIndex((option) => option.value === theme);
const indexOfLocale = (locale: Locale) =>
  LANGUAGE_OPTIONS.findIndex((option) => option.value === locale);

/** The two rows at the top of the account menu. */
export function MenuPreferences() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [picked, pickTheme] = useThemePick();
  const [locale, setLocale] = useLanguage();
  const themeLabel = useId();
  const languageLabel = useId();

  return (
    <>
      <div className={rowClass}>
        <span id={themeLabel}>{t("preferences.theme")}</span>
        <DropdownMenuRadioGroup aria-labelledby={themeLabel} value={theme} className={trackClass}>
          <SelectedPill index={indexOfTheme(theme)} count={THEME_OPTIONS.length} />
          {THEME_OPTIONS.map(({ value, icon: Icon }) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              aria-label={t(`preferences.${value}`)}
              title={t(`preferences.${value}`)}
              onSelect={(event) => {
                event.preventDefault();
                pickTheme(value, event.currentTarget as Element);
              }}
              className={menuOptionClass}
            >
              <Icon aria-hidden className={cn(picked === value && "icon-turn")} />
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </div>
      <div className={rowClass}>
        <span id={languageLabel}>{t("preferences.language")}</span>
        <DropdownMenuRadioGroup
          aria-labelledby={languageLabel}
          value={locale}
          className={trackClass}
        >
          <SelectedPill index={indexOfLocale(locale)} count={LANGUAGE_OPTIONS.length} />
          {LANGUAGE_OPTIONS.map(({ value, label, name }) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              lang={value}
              title={name}
              onSelect={(event) => {
                event.preventDefault();
                setLocale(value);
              }}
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
  const [picked, pickTheme] = useThemePick();
  const [locale, setLocale] = useLanguage();

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div role="group" aria-label={t("preferences.theme")} className={trackClass}>
        <SelectedPill index={indexOfTheme(theme)} count={THEME_OPTIONS.length} />
        {THEME_OPTIONS.map(({ value, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={theme === value}
            aria-label={t(`preferences.${value}`)}
            title={t(`preferences.${value}`)}
            onClick={(event) => pickTheme(value, event.currentTarget)}
            className={cn(optionClass, theme === value && "text-ink")}
          >
            <Icon aria-hidden className={cn(picked === value && "icon-turn")} />
          </button>
        ))}
      </div>
      <div role="group" aria-label={t("preferences.language")} className={trackClass}>
        <SelectedPill index={indexOfLocale(locale)} count={LANGUAGE_OPTIONS.length} />
        {LANGUAGE_OPTIONS.map(({ value, label, name }) => (
          <button
            key={value}
            type="button"
            lang={value}
            aria-pressed={locale === value}
            title={name}
            onClick={() => setLocale(value)}
            className={cn(optionClass, locale === value && "text-ink")}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
