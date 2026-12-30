import { LOCALES, type Locale } from "@cpsdesk/contracts";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { languageOption } from "@/shared/preferences/language-options";
import { FIELD_LABEL } from "@/shared/ui/form-field";
import { ChoiceChips } from "../choice-chips";

interface LanguageFieldProps {
  value: Locale;
  onChange: (language: Locale) => void;
}

/** What the contract is written in. Each language goes by its own name. */
export function LanguageField({ value, onChange }: LanguageFieldProps) {
  const { t } = useTranslation();
  const labelId = useId();
  return (
    <div className="grid gap-2">
      <span id={labelId} className={FIELD_LABEL}>
        {t("contracts.language")}
      </span>
      <ChoiceChips
        labelledBy={labelId}
        value={value}
        onChange={onChange}
        chips={LOCALES.map((locale) => ({
          value: locale,
          label: <span lang={locale}>{languageOption(locale).name}</span>,
        }))}
      />
    </div>
  );
}
