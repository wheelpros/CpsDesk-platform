import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Input } from "@/shared/ui/input";

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
}

/** The search over a list. On a phone it shares its line, so it only says "Search". */
export function SearchBox({ value, onChange, label }: SearchBoxProps) {
  const { t } = useTranslation();
  const shown = useIsPhone() ? t("shared.filters.search") : label;
  return (
    <Input
      type="search"
      icon={Search}
      dir="auto"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={shown}
      aria-label={shown}
      className="h-11 bg-surface tablet:h-13 tablet:rounded-panel tablet:text-[15px]"
    />
  );
}
