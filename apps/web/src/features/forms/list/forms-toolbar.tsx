import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { FilterSelect, type FilterOption } from "@/shared/ui/filter-select";
import { Input } from "@/shared/ui/input";
import { ViewSwitch, type CollectionView } from "@/shared/ui/view-switch";

interface FormsToolbarProps<S extends string> {
  typed: string;
  onSearch: (value: string) => void;
  status: S | null;
  statuses: readonly FilterOption<S>[];
  onStatus: (status: S | null) => void;
  view: CollectionView;
  onView: (view: CollectionView) => void;
  /** Staff only: the client, before the status. */
  clientFilter?: ReactNode;
}

/** Search, the filters side by side, and grid or list. */
export function FormsToolbar<S extends string>({
  typed,
  onSearch,
  status,
  statuses,
  onStatus,
  view,
  onView,
  clientFilter,
}: FormsToolbarProps<S>) {
  const { t } = useTranslation();
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2.5">
      <div className="min-w-0 flex-[1_1_100%] tablet:flex-[1_1_15rem]">
        <Input
          type="search"
          icon={Search}
          dir="auto"
          value={typed}
          onChange={(event) => onSearch(event.target.value)}
          placeholder={t("forms.search")}
          aria-label={t("forms.search")}
          className="h-12 bg-surface text-base tablet:h-11 tablet:text-sm"
        />
      </div>
      {clientFilter}
      <FilterSelect
        label={t("forms.filters.status")}
        allLabel={t("forms.filters.allStatuses")}
        options={statuses}
        value={status}
        onChange={onStatus}
        className={FILTER_CLASS}
      />
      <ViewSwitch value={view} onChange={onView} />
    </div>
  );
}

/** Filters share a phone's row with the view switch. */
export const FILTER_CLASS =
  "h-11.5 min-w-0 flex-1 basis-0 tablet:h-11 tablet:w-44 tablet:flex-none";
