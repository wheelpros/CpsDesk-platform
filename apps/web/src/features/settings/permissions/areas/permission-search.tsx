import { ChevronsDownUp, ChevronsUpDown, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

interface PermissionSearchProps {
  query: string;
  onQuery: (query: string) => void;
  allOpen: boolean;
  onToggleAll: () => void;
}

/** The card header's search and Open all. While searching every match is open, so Open all rests. */
export function PermissionSearch({ query, onQuery, allOpen, onToggleAll }: PermissionSearchProps) {
  const { t } = useTranslation();
  const label = t("settings.permissions.search");
  const searching = query.trim() !== "";
  return (
    <div className="flex w-full flex-wrap items-center gap-2.5 tablet:w-auto tablet:self-center">
      <div className="min-w-0 flex-1 tablet:w-72 tablet:flex-none">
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
      <Button variant="secondary" disabled={searching} onClick={onToggleAll}>
        {allOpen ? <ChevronsDownUp aria-hidden /> : <ChevronsUpDown aria-hidden />}
        {t(allOpen ? "settings.permissions.closeAll" : "settings.permissions.openAll")}
      </Button>
    </div>
  );
}
