import { useTranslation } from "react-i18next";
import { FilterSelect, type FilterOption } from "@/shared/ui/filter-select";
import { ViewSwitch, type CollectionView } from "@/shared/ui/view-switch";
import { FormsSearch } from "./forms-search";

interface FormsToolbarProps<S extends string> {
  typed: string;
  onSearch: (value: string) => void;
  status: S | null;
  statuses: readonly FilterOption<S>[];
  onStatus: (status: S | null) => void;
  view: CollectionView;
  onView: (view: CollectionView) => void;
}

/** The client's toolbar: search, the status, and grid or list. */
export function FormsToolbar<S extends string>({
  typed,
  onSearch,
  status,
  statuses,
  onStatus,
  view,
  onView,
}: FormsToolbarProps<S>) {
  const { t } = useTranslation();
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2.5">
      <div className="min-w-0 flex-[1_1_100%] tablet:flex-[1_1_15rem]">
        <FormsSearch typed={typed} onSearch={onSearch} />
      </div>
      <FilterSelect
        label={t("forms.filters.status")}
        allLabel={t("forms.filters.allStatuses")}
        options={statuses}
        value={status}
        onChange={onStatus}
        className="h-11.5 min-w-0 flex-1 basis-0 tablet:h-11 tablet:w-44 tablet:flex-none"
      />
      <ViewSwitch value={view} onChange={onView} />
    </div>
  );
}
