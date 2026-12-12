import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

interface PermissionSearchProps {
  query: string;
  onQuery: (query: string) => void;
  allOpen: boolean;
  onToggleAll: () => void;
}

/** Filters permissions as they type; Open all and Close all step aside while searching. */
export function PermissionSearch({ query, onQuery, allOpen, onToggleAll }: PermissionSearchProps) {
  const { t } = useTranslation();
  const label = t("settings.permissions.search");
  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-4 py-3 tablet:px-6">
      <div className="min-w-0 flex-1 tablet:max-w-sm">
        <Input
          type="search"
          icon={Search}
          dir="auto"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder={label}
          aria-label={label}
          className="h-10 bg-surface"
        />
      </div>
      {!query.trim() && (
        <Button variant="ghost" size="sm" onClick={onToggleAll}>
          {t(allOpen ? "settings.permissions.closeAll" : "settings.permissions.openAll")}
        </Button>
      )}
    </div>
  );
}
