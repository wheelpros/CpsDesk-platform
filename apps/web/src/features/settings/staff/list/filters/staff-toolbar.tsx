import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { FilterChips } from "@/shared/ui/filters/filter-chips";
import { FiltersDialog } from "@/shared/ui/filters/filters-dialog";
import { FilterSelect } from "@/shared/ui/filter-select";
import { SettledSearch } from "@/shared/ui/filters/settled-search";
import { staffOptionsQuery } from "../../staff-api";
import { RetryNotice } from "../../retry-notice";
import { activeFilters, type StaffSearch } from "../../staff-search";
import { staffFilters } from "./staff-filters";

interface StaffToolbarProps {
  search: StaffSearch;
  set: (change: Partial<StaffSearch>) => void;
  clear: () => void;
  /** How many people the filters leave, for the phone's Show button. */
  total: number | undefined;
}

/** Search and filters: one row on a wide screen, one Filters button on a phone. */
export function StaffToolbar({ search, set, clear, total }: StaffToolbarProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const options = useQuery(staffOptionsQuery);
  const filters = staffFilters(t, options.data?.departments ?? [], search, set);
  const failure = options.isError && (
    <RetryNotice message={t("settings.staff.form.optionsFailed")} query={options} />
  );
  const searchBox = (
    <SettledSearch
      value={search.q}
      onChange={(q) => set({ q })}
      label={t("settings.staff.search")}
    />
  );

  if (isPhone) {
    return (
      <div className="flex items-center gap-2 border-b border-line px-4 py-3.5">
        <div className="min-w-0 flex-1">{searchBox}</div>
        <FiltersDialog
          active={activeFilters(search)}
          total={total}
          onClear={clear}
          showLabel={t("settings.staff.showPeople", { count: total ?? 0 })}
        >
          {filters.map(({ key, ...filter }) => (
            <FilterChips key={key} legend={filter.label} {...filter} />
          ))}
          {failure}
        </FiltersDialog>
      </div>
    );
  }
  return (
    <div className="grid gap-2.5 border-b border-line px-6 py-3.5">
      <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,11rem))] gap-2.5">
        {searchBox}
        {filters.map(({ key, ...filter }) => (
          <FilterSelect key={key} {...filter} className="h-11 w-full" />
        ))}
      </div>
      {failure}
    </div>
  );
}
