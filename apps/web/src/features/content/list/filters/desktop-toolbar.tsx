import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FilterSelect } from "@/shared/ui/filter-select";
import { ViewSwitch } from "@/shared/ui/view-switch";
import type { ContentToolbarProps } from "./toolbar-props";
import { sortOptions, stageOptions, typeOptions } from "./filter-options";
import { SearchBox } from "./search-box";

/** Desktop: the search on its own line, then a row of drop-downs with the view at the end. */
export function DesktopToolbar({ filters, client, view, onView }: ContentToolbarProps) {
  const { t } = useTranslation();
  const { values, set } = filters;
  return (
    <div className="mb-4 grid gap-3">
      <SearchBox filters={filters} label={t("content.search.long")} />
      <div className="flex flex-wrap items-center gap-2.5">
        <FilterSelect
          label={t("content.filters.type")}
          allLabel={t("content.filters.allTypes")}
          options={typeOptions(t)}
          value={values.type}
          onChange={(type) => set({ type })}
        />
        <FilterSelect
          label={t("content.filters.stage")}
          allLabel={t("content.filters.allStages")}
          options={stageOptions(t)}
          value={values.stage}
          onChange={(stage) => set({ stage })}
        />
        {client}
        <FilterSelect
          label={t("content.filters.sort")}
          options={sortOptions(t)}
          value={values.sort}
          onChange={(sort) => set({ sort: sort ?? values.sort })}
        />
        {filters.active > 0 && (
          <Button variant="ghost" onClick={filters.clear}>
            {t("content.filters.clear")}
          </Button>
        )}
        <div className="ms-auto">
          <ViewSwitch value={view} onChange={onView} />
        </div>
      </div>
    </div>
  );
}
