import type { KindCounts } from "@cpsdesk/contracts";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Button } from "@/shared/ui/button";
import { FilterSelect } from "@/shared/ui/filter-select";
import { Input } from "@/shared/ui/input";
import { ViewSwitch, type CollectionView } from "@/shared/ui/view-switch";
import { FilterChips } from "@/shared/ui/filters/filter-chips";
import { kindOptions, sortOptions, statusOptions } from "./filter-options";
import { FiltersDialog } from "@/shared/ui/filters/filters-dialog";
import { activeCount, type useFileFilters } from "./use-file-filters";

interface FileToolbarProps<S extends string> {
  filters: ReturnType<typeof useFileFilters<S>>;
  statuses: readonly S[];
  kinds: KindCounts | undefined;
  total: number | undefined;
  view: CollectionView;
  onView: (view: CollectionView) => void;
  searchLabel: string;
  /** Staff only: the folder and the client, before and after the type and status. */
  folder?: ReactNode;
  client?: ReactNode;
  /** Folders the search found, under the box. */
  hits?: ReactNode;
}

/**
 * Search and filters. On desktop a row of drop-downs; on a phone one line of
 * search, the filter icon and the view, with every filter in a pop-up.
 */
export function FileToolbar<S extends string>(props: FileToolbarProps<S>) {
  const isPhone = useIsPhone();
  return isPhone ? <PhoneToolbar {...props} /> : <DesktopToolbar {...props} />;
}

function SearchBox<S extends string>({ filters, searchLabel }: FileToolbarProps<S>) {
  return (
    <Input
      type="search"
      icon={Search}
      dir="auto"
      value={filters.typed}
      onChange={(event) => filters.search(event.target.value)}
      placeholder={searchLabel}
      aria-label={searchLabel}
      className="h-11 bg-surface tablet:h-13 tablet:rounded-panel tablet:text-[15px]"
    />
  );
}

function DesktopToolbar<S extends string>(props: FileToolbarProps<S>) {
  const { t } = useTranslation();
  const { filters, statuses, kinds, folder, client, hits, view, onView } = props;
  const { values, set } = filters;
  return (
    <div className="mb-4 grid gap-3">
      <SearchBox {...props} />
      {hits}
      <div className="flex flex-wrap items-center gap-2.5">
        {folder}
        <FilterSelect
          label={t("files.filters.type")}
          allLabel={t("files.filters.allTypes")}
          options={kindOptions(t, kinds, values.kind)}
          value={values.kind}
          onChange={(kind) => set({ kind })}
        />
        <FilterSelect
          label={t("files.filters.status")}
          allLabel={t("files.filters.allStatuses")}
          options={statusOptions(t, statuses)}
          value={values.status}
          onChange={(status) => set({ status })}
        />
        {client}
        <FilterSelect
          label={t("files.filters.sort")}
          options={sortOptions(t)}
          value={values.sort}
          onChange={(sort) => set({ sort: sort ?? "newest" })}
        />
        {activeCount(values) > 0 && (
          <Button variant="ghost" onClick={filters.clear}>
            {t("files.filters.clear")}
          </Button>
        )}
        <div className="ms-auto">
          <ViewSwitch value={view} onChange={onView} />
        </div>
      </div>
    </div>
  );
}

function PhoneToolbar<S extends string>(props: FileToolbarProps<S>) {
  const { t } = useTranslation();
  const { filters, statuses, kinds, total, folder, client, hits, view, onView } = props;
  const { values, set } = filters;
  return (
    <div className="mb-3.5 grid gap-3">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <SearchBox {...props} searchLabel={t("files.search.short")} />
        </div>
        <FiltersDialog active={activeCount(values)} total={total} onClear={filters.clear}>
          {folder && <FilterGroup label={t("files.filters.folder")}>{folder}</FilterGroup>}
          <FilterChips
            legend={t("files.filters.type")}
            allLabel={t("files.filters.allTypes")}
            options={kindOptions(t, kinds, values.kind)}
            value={values.kind}
            onChange={(kind) => set({ kind })}
          />
          <FilterChips
            legend={t("files.filters.status")}
            allLabel={t("files.filters.allStatuses")}
            options={statusOptions(t, statuses)}
            value={values.status}
            onChange={(status) => set({ status })}
          />
          {client && <FilterGroup label={t("files.filters.client")}>{client}</FilterGroup>}
          <FilterChips
            legend={t("files.filters.sort")}
            options={sortOptions(t)}
            value={values.sort}
            onChange={(sort) => set({ sort: sort ?? "newest" })}
          />
        </FiltersDialog>
        <ViewSwitch value={view} onChange={onView} />
      </div>
      {hits}
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <span className="text-[13px] font-bold text-ink-muted">{label}</span>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}
