import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Button } from "@/shared/ui/button";
import { FilterSelect } from "@/shared/ui/filter-select";
import { FilterChips } from "@/shared/ui/filters/filter-chips";
import { FiltersDialog } from "@/shared/ui/filters/filters-dialog";
import { Input } from "@/shared/ui/input";
import { ViewSwitch, type CollectionView } from "@/shared/ui/view-switch";
import { sortOptions, stageOptions, typeOptions } from "../filters/filter-options";
import type { ContentFilters } from "../filters/use-content-filters";

interface StaffContentFiltersProps {
  filters: ContentFilters;
  total: number | undefined;
  /** The client picker, which needs the options the page loads. */
  client: ReactNode;
  view: CollectionView;
  onView: (view: CollectionView) => void;
}

/**
 * The Projects list's filter bar: search, then the drop-downs beside it and
 * the cards or table switch. On a phone the drop-downs move into the filter pop-up.
 */
export function StaffContentFilters(props: StaffContentFiltersProps) {
  const { filters, total, client } = props;
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const { values, set } = filters;
  // The phone's box is narrow beside the filter and view buttons, so it takes the short wording.
  const searchLabel = t(isPhone ? "content.search.short" : "content.search.long");
  const search = (
    <Input
      type="search"
      icon={Search}
      dir="auto"
      value={filters.typed}
      onChange={(event) => filters.search(event.target.value)}
      placeholder={searchLabel}
      aria-label={searchLabel}
    />
  );

  if (isPhone) {
    return (
      <div className="flex items-center gap-2 border-b border-line px-4 py-3.5">
        <div className="min-w-0 flex-1">{search}</div>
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
          <div className="grid gap-2">
            <span className="text-[13px] font-bold text-ink-muted">
              {t("content.filters.client")}
            </span>
            <div className="flex gap-2">{client}</div>
          </div>
          <FilterChips
            legend={t("content.filters.sort")}
            options={sortOptions(t)}
            value={values.sort}
            onChange={(sort) => set({ sort: sort ?? values.sort })}
          />
        </FiltersDialog>
        <ViewSwitch value={props.view} onChange={props.onView} />
      </div>
    );
  }

  return (
    <div className="grid gap-3 border-b border-line px-6 py-3.5 wide:grid-cols-[minmax(0,1fr)_auto]">
      {search}
      <div className="flex flex-wrap items-center gap-2">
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
          <ViewSwitch value={props.view} onChange={props.onView} />
        </div>
      </div>
    </div>
  );
}
