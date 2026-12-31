import type { KindCounts } from "@cpsdesk/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CollectionToolbar } from "@/shared/ui/collection/toolbar/collection-toolbar";
import { SearchBox } from "@/shared/ui/collection/toolbar/search-box";
import { choiceFilter, controlFilter } from "@/shared/ui/collection/toolbar/toolbar-filters";
import type { CollectionView } from "@/shared/ui/view-switch";
import { kindOptions, sortOptions, statusOptions } from "./filter-options";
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

/** Search and filters over the files, for staff and clients. */
export function FileToolbar<S extends string>(props: FileToolbarProps<S>) {
  const { t } = useTranslation();
  const { filters, statuses, kinds, total, view, onView, searchLabel, folder, client, hits } =
    props;
  const { values, set } = filters;
  const shown = [
    folder ? controlFilter("folder", t("files.filters.folder"), folder) : null,
    choiceFilter({
      key: "type",
      label: t("files.filters.type"),
      allLabel: t("files.filters.allTypes"),
      options: kindOptions(t, kinds, values.kind),
      value: values.kind,
      onChange: (kind) => set({ kind }),
    }),
    choiceFilter({
      key: "status",
      label: t("files.filters.status"),
      allLabel: t("files.filters.allStatuses"),
      options: statusOptions(t, statuses),
      value: values.status,
      onChange: (status) => set({ status }),
    }),
    client ? controlFilter("client", t("files.filters.client"), client) : null,
    choiceFilter({
      key: "sort",
      label: t("files.filters.sort"),
      options: sortOptions(t),
      value: values.sort,
      onChange: (sort) => set({ sort: sort ?? "newest" }),
    }),
  ].filter((filter) => filter !== null);

  return (
    <CollectionToolbar
      search={<SearchBox value={filters.typed} onChange={filters.search} label={searchLabel} />}
      filters={shown}
      active={activeCount(values)}
      onClear={filters.clear}
      showLabel={t("files.filters.show", { count: total ?? 0 })}
      view={view}
      onView={onView}
      hits={hits}
    />
  );
}
