import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useId, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { useAgency } from "@/shared/agency/agency-context";
import { cn } from "@/shared/lib/cn";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/shared/ui/dropdown-menu";
import { switchTheme, useTheme, type Theme } from "../theme/theme";
import { centreOf } from "../theme/view-transition";
import { CornerLanguage, MenuLanguage } from "./language-menu";

/*
 * Theme and language, together: as two rows at the top of the account menu in
 * the app, and as two compact switches in the corner of the signed-out pages.
 * A theme pick applies at once; in the menu it leaves the menu open. The sales
 * desk is in English only, so it offers the theme alone.
 */

const THEME_OPTIONS: { value: Theme; icon: LucideIcon }[] = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Monitor },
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

const indexOfTheme = (theme: Theme) => THEME_OPTIONS.findIndex((option) => option.value === theme);

/** The two rows at the top of the account menu. */
export function MenuPreferences() {
  const { t } = useTranslation();
  const { salesDesk } = useAgency();
  const theme = useTheme();
  const [picked, pickTheme] = useThemePick();
  const themeLabel = useId();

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
      {!salesDesk && <MenuLanguage />}
    </>
  );
}

/** The same two switches for pages with no account menu (Log In, Register, password pages). */
export function CornerPreferences({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { salesDesk } = useAgency();
  const theme = useTheme();
  const [picked, pickTheme] = useThemePick();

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
      {!salesDesk && <CornerLanguage />}
    </div>
  );
}
