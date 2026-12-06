import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Input } from "@/shared/ui/input";

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Finds a chat by the name of who it is with. */
export function SearchBox({ value, onChange, className }: SearchBoxProps) {
  const { t } = useTranslation();
  return (
    <div className={className}>
      <Input
        type="search"
        icon={Search}
        dir="auto"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t("messages.search")}
        aria-label={t("messages.search")}
      />
    </div>
  );
}
