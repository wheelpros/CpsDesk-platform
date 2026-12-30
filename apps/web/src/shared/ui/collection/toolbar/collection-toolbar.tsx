import { Fragment, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Button } from "@/shared/ui/button";
import { FiltersDialog } from "@/shared/ui/filters/filters-dialog";
import { ViewSwitch, type CollectionView } from "@/shared/ui/view-switch";
import type { ToolbarFilter } from "./toolbar-filters";

interface CollectionToolbarProps {
  search: ReactNode;
  filters: readonly ToolbarFilter[];
  /** How many filters are on. */
  active: number;
  onClear: () => void;
  /** The phone pop-up's button, naming what the filters leave. */
  showLabel: string;
  view: CollectionView;
  onView: (view: CollectionView) => void;
  /** Under the search box, such as folders it found. */
  hits?: ReactNode;
}

/**
 * Search and filters over a list. On desktop a row of drop-downs; on a phone one
 * line of search, the filter icon and the view, with every filter in a pop-up.
 */
export function CollectionToolbar(props: CollectionToolbarProps) {
  return useIsPhone() ? <PhoneToolbar {...props} /> : <WideToolbar {...props} />;
}

function WideToolbar(props: CollectionToolbarProps) {
  const { t } = useTranslation();
  const { search, filters, active, onClear, view, onView, hits } = props;
  return (
    <div className="mb-4 grid gap-3">
      {search}
      {hits}
      <div className="flex flex-wrap items-center gap-2.5">
        {filters.map((filter) => (
          <Fragment key={filter.key}>{filter.wide}</Fragment>
        ))}
        {active > 0 && (
          <Button variant="ghost" onClick={onClear}>
            {t("shared.filters.clear")}
          </Button>
        )}
        <div className="ms-auto">
          <ViewSwitch value={view} onChange={onView} />
        </div>
      </div>
    </div>
  );
}

function PhoneToolbar(props: CollectionToolbarProps) {
  const { search, filters, active, onClear, showLabel, view, onView, hits } = props;
  return (
    <div className="mb-3.5 grid gap-3">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">{search}</div>
        <FiltersDialog active={active} onClear={onClear} showLabel={showLabel}>
          {filters.map((filter) => (
            <Fragment key={filter.key}>{filter.phone}</Fragment>
          ))}
        </FiltersDialog>
        <ViewSwitch value={view} onChange={onView} />
      </div>
      {hits}
    </div>
  );
}
