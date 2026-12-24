import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Input } from "@/shared/ui/input";

interface FormsSearchProps {
  typed: string;
  onSearch: (value: string) => void;
}

export function FormsSearch({ typed, onSearch }: FormsSearchProps) {
  const { t } = useTranslation();
  return (
    <Input
      type="search"
      icon={Search}
      dir="auto"
      value={typed}
      onChange={(event) => onSearch(event.target.value)}
      placeholder={t("forms.search")}
      aria-label={t("forms.search")}
      className="h-12 bg-surface text-base tablet:h-11 tablet:text-sm"
    />
  );
}
