import {
  CLIENT_CONTRACT_FILTERS,
  CONTRACT_FILTERS,
  CONTRACT_SORTS,
  CONTRACT_TYPES,
} from "@cpsdesk/contracts";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { CollectionToolbar } from "@/shared/ui/collection/toolbar/collection-toolbar";
import { SearchBox } from "@/shared/ui/collection/toolbar/search-box";
import { choiceFilter, controlFilter } from "@/shared/ui/collection/toolbar/toolbar-filters";
import { useSettledSearch } from "@/shared/ui/filters/use-settled-search";
import type { CollectionView } from "@/shared/ui/view-switch";
import { ClientSearchFilter } from "./client-search-filter";
import { activeFilters } from "./contracts-search";
import type { ContractsSearchState } from "./use-contracts-search";

interface ContractsToolbarProps {
  /** Staff also narrow the list to one client; a client never sees a draft. */
  side: "staff" | "client";
  state: ContractsSearchState;
  total: number | undefined;
  view: CollectionView;
  onView: (view: CollectionView) => void;
}

/** Search and filters over the contracts, kept in the address. */
export function ContractsToolbar({ side, state, total, view, onView }: ContractsToolbarProps) {
  const { t } = useTranslation();
  const { search, set, clear } = state;
  const isStaff = side === "staff";
  const searchFor = useCallback((q: string | undefined) => set({ q }), [set]);
  const [typed, setTyped] = useSettledSearch(search.q, searchFor);
  const filters = [
    choiceFilter({
      key: "status",
      label: t("contracts.filters.status"),
      allLabel: t("contracts.filters.allStatuses"),
      options: (isStaff ? CONTRACT_FILTERS : CLIENT_CONTRACT_FILTERS).map((status) => ({
        value: status,
        label: t(`contracts.status.${status}`),
      })),
      value: search.status ?? null,
      onChange: (status) => set({ status: status ?? undefined }),
    }),
    choiceFilter({
      key: "type",
      label: t("contracts.filters.type"),
      allLabel: t("contracts.filters.allTypes"),
      options: CONTRACT_TYPES.map((type) => ({ value: type, label: t(`contracts.type.${type}`) })),
      value: search.type ?? null,
      onChange: (type) => set({ type: type ?? undefined }),
    }),
    choiceFilter({
      key: "sort",
      label: t("contracts.filters.sort"),
      options: CONTRACT_SORTS.map((sort) => ({ value: sort, label: t(`contracts.sort.${sort}`) })),
      value: search.sort ?? "newest",
      onChange: (sort) => set({ sort: sort === "newest" ? undefined : (sort ?? undefined) }),
    }),
  ];
  const clientFilter = controlFilter(
    "client",
    t("contracts.filters.client"),
    <ClientSearchFilter value={search.client} onChange={(client) => set({ client })} />,
  );
  return (
    <CollectionToolbar
      search={<SearchBox value={typed} onChange={setTyped} label={t(`contracts.search.${side}`)} />}
      filters={isStaff ? [clientFilter, ...filters] : filters}
      active={activeFilters(search)}
      onClear={clear}
      showLabel={t("contracts.filters.show", { count: total ?? 0 })}
      view={view}
      onView={onView}
    />
  );
}
