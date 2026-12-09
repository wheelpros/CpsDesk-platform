import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";

interface FilterBarProps {
  search: ReactNode;
  filters: ReactNode;
  isFiltered: boolean;
  onClear: () => void;
}

/**
 * The top of a list card, as on Projects: the search at the start, the
 * filters at the end, and Clear once anything narrows the list. On a phone
 * the search takes its own line.
 */
export function FilterBar({ search, filters, isFiltered, onClear }: FilterBarProps) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-3 border-b border-line px-4 py-3.5 tablet:grid-cols-[minmax(0,1fr)_auto] tablet:px-6">
      {search}
      <div className="flex flex-wrap items-center gap-2">
        {filters}
        {isFiltered && (
          <Button variant="ghost" onClick={onClear}>
            {t("inquiries.filters.clear")}
          </Button>
        )}
      </div>
    </div>
  );
}
