import { Check, ChevronRight, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItemIndicator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { LANGUAGE_OPTIONS, languageOption } from "./language-options";
import { useLanguage } from "./use-language";

/*
 * Six languages don't fit a segmented switch, so the language is a short
 * list: a nested menu in the account menu, a small menu in the corner of the
 * signed-out pages. A pick applies at once; in the account menu it stays open.
 */

const itemClass =
  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] data-[highlighted]:bg-nav-hover data-[state=checked]:font-bold";

function LanguageItems({ keepOpen }: { keepOpen: boolean }) {
  const [locale, setLocale] = useLanguage();
  return (
    <DropdownMenuRadioGroup value={locale}>
      {LANGUAGE_OPTIONS.map(({ value, name }) => (
        <DropdownMenuRadioItem
          key={value}
          value={value}
          lang={value}
          onSelect={(event) => {
            if (keepOpen) event.preventDefault();
            setLocale(value);
          }}
          className={itemClass}
        >
          <span className="flex-1 text-start">{name}</span>
          <span className="grid size-4 place-items-center">
            <DropdownMenuItemIndicator>
              <Check aria-hidden className="size-4" />
            </DropdownMenuItemIndicator>
          </span>
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}

/** The language row of the account menu, opening the list beside it. */
export function MenuLanguage() {
  const { t } = useTranslation();
  const [locale] = useLanguage();
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className="justify-between">
        <span>{t("preferences.language")}</span>
        <span className="flex items-center gap-1 text-ink-muted">
          <span lang={locale}>{languageOption(locale).name}</span>
          <ChevronRight aria-hidden className="rtl:-scale-x-100" />
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        <LanguageItems keepOpen />
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

/** The compact language switch for pages with no account menu. */
export function CornerLanguage({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [locale] = useLanguage();
  const current = languageOption(locale);
  return (
    // Not modal, like the account menu: nothing on the page goes under aria-hidden.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        title={t("preferences.language")}
        className={cn(
          "flex h-8 items-center gap-1.5 rounded-lg bg-nav-hover px-2.5 text-xs font-bold text-ink hover:text-ink [&_svg]:size-3.75",
          className,
        )}
      >
        <Languages aria-hidden />
        {/* The visible code is short; the name read out says what the button is. */}
        <span className="sr-only">{t("preferences.languageNamed", { name: current.name })}</span>
        <span aria-hidden lang={locale}>
          {current.short}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <LanguageItems keepOpen={false} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
