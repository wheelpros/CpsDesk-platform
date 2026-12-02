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
import { sortOptions, stageOptions, typeOptions } from "./filter-options";
import type { ContentFilters } from "./use-content-filters";

interface ContentToolbarProps {
  filters: ContentFilters;
  total: number | undefined;
  view: CollectionView;
  onView: (view: CollectionView) => void;
  /** Staff only: the client picker, after the type and stage. */
  client?: ReactNode;
}

/**
 * The same bar as Files: a big search, then the drop-downs and the view on
 * desktop; on a phone one line of search, the filter icon and the view.
 */
export function ContentToolbar(props: ContentToolbarProps) {
  const isPhone = useIsPhone();
  return isPhone ? <PhoneToolbar {...props} /> : <DesktopToolbar {...props} />;
}

function SearchBox({ filters, label }: { filters: ContentFilters; label: string }) {
  return (
    <Input
      type="search"
      icon={Search}
      dir="auto"
      value={filters.typed}
      onChange={(event) => filters.search(event.target.value)}
      placeholder={label}
      aria-label={label}
      className="h-11 bg-surface tablet:h-13 tablet:rounded-panel tablet:text-[15px]"
    />
  );
}

function DesktopToolbar({ filters, client, view, onView }: ContentToolbarProps) {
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

function PhoneToolbar({ filters, total, client, view, onView }: ContentToolbarProps) {
  const { t } = useTranslation();
  const { values, set } = filters;
  return (
    <div className="mb-3.5 flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <SearchBox filters={filters} label={t("content.search.short")} />
      </div>
      <FiltersDialog active={filters.active} total={total} onClear={filters.clear}>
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
