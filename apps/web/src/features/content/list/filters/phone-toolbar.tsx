import { useTranslation } from "react-i18next";
import { FilterChips } from "@/shared/ui/filters/filter-chips";
import { FiltersDialog } from "@/shared/ui/filters/filters-dialog";
import { ViewSwitch } from "@/shared/ui/view-switch";
import type { ContentToolbarProps } from "./toolbar-props";
import { sortOptions, stageOptions, typeOptions } from "./filter-options";
import { SearchBox } from "./search-box";

/** Phone: search, the filter icon and the view on one line; every filter in the pop-up. */
export function PhoneToolbar({ filters, total, client, view, onView }: ContentToolbarProps) {
  const { t } = useTranslation();
  const { values, set } = filters;
  return (
    <div className="mb-3.5 flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <SearchBox filters={filters} label={t("content.search.short")} />
      </div>
      <FiltersDialog
        active={filters.active}
        onClear={filters.clear}
        showLabel={t("content.filters.show", { count: total ?? 0 })}
      >
        <FilterChips
          legend={t("content.filters.type")}
          allLabel={t("content.filters.allTypes")}
          options={typeOptions(t)}
          value={values.type}
          onChange={(type) => set({ type })}
        />
        <FilterChips
          legend={t("content.filters.stage")}
          allLabel={t("content.filters.allStages")}
          options={stageOptions(t)}
          value={values.stage}
          onChange={(stage) => set({ stage })}
        />
        {client && (
          <div className="grid gap-2">
            <span className="text-[13px] font-bold text-ink-muted">
              {t("content.filters.client")}
            </span>
            <div className="flex gap-2">{client}</div>
          </div>
        )}
        <FilterChips
          legend={t("content.filters.sort")}
          options={sortOptions(t)}
          value={values.sort}
          onChange={(sort) => set({ sort: sort ?? values.sort })}
        />
      </FiltersDialog>
      <ViewSwitch value={view} onChange={onView} />
    </div>
  );
}
