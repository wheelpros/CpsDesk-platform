import type { ReportOptions } from "@cpsdesk/contracts";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Button } from "@/shared/ui/button";
import { FiltersDialog } from "@/shared/ui/filters/filters-dialog";
import { SettledSearch } from "@/shared/ui/filters/settled-search";
import { activeFilters, type ReportsSearch } from "../reports-search";
import { TeamFilters } from "./team-filters";

interface TeamToolbarProps {
  people: ReportOptions["people"];
  search: ReportsSearch;
  set: (change: Partial<ReportsSearch>) => void;
  clear: () => void;
  total: number | undefined;
}

/** Search and filters on one line; on a phone the search, with the filters behind a button. */
export function TeamToolbar({ people, search, set, clear, total }: TeamToolbarProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const active = activeFilters(search);
  const searchFor = useCallback((q: string | undefined) => set({ q }), [set]);
  const box = (
    <SettledSearch value={search.q} onChange={searchFor} label={t("reports.filters.search")} />
  );
  const filters = <TeamFilters people={people} search={search} set={set} />;
  if (isPhone) {
    return (
      <div className="mb-3.5 flex items-center gap-2">
        <div className="min-w-0 flex-1">{box}</div>
        <FiltersDialog
          active={active}
          total={total}
          onClear={clear}
          showLabel={t("reports.filters.show")}
        >
          <div className="grid gap-3 [&>*]:w-full">{filters}</div>
        </FiltersDialog>
      </div>
    );
  }
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5">
      <div className="min-w-64 flex-1">{box}</div>
      {filters}
      {(active > 0 || search.q) && (
        <Button variant="ghost" onClick={clear}>
          {t("reports.filters.clear")}
        </Button>
      )}
    </div>
  );
}
