import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";
import { useIsPhone } from "@/shared/hooks/use-is-phone";
import { Button } from "@/shared/ui/button";
import { FiltersDialog } from "@/shared/ui/filters/filters-dialog";
import { Input } from "@/shared/ui/input";
import { TrackingFilters } from "./tracking-filters";
import { activeFilters, type TrackingSearch } from "./tracking-search";

interface TrackingToolbarProps {
  search: TrackingSearch;
  set: (change: Partial<TrackingSearch>) => void;
  clear: () => void;
  /** How many changes the filters leave, for the phone's Show button. */
  total: number | undefined;
}

/** Types into the address once the person pauses, so each key press isn't a request. */
function SearchBox({
  search,
  set,
  label,
}: Pick<TrackingToolbarProps, "search" | "set"> & { label: string }) {
  const [typed, setTyped] = useState(search.q ?? "");
  const settled = useDebouncedValue(typed.trim());
  useEffect(() => setTyped(search.q ?? ""), [search.q]);
  const sent = useRef(settled);
  useEffect(() => {
    if (settled === sent.current) return;
    sent.current = settled;
    set({ q: settled || undefined });
  }, [settled, set]);
  return (
    <Input
      type="search"
      icon={Search}
      dir="auto"
      value={typed}
      onChange={(event) => setTyped(event.target.value)}
      placeholder={label}
      aria-label={label}
      className="h-11 bg-surface"
    />
  );
}

/**
 * Search and filters. On a wide screen all on one row; on a phone the search
 * and one Filters button holding every filter, time included.
 */
export function TrackingToolbar(props: TrackingToolbarProps) {
  const { t } = useTranslation();
  const isPhone = useIsPhone();
  const active = activeFilters(props.search);
  if (isPhone) {
    return (
      <div className="mb-3.5 flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <SearchBox {...props} label={t("tracking.filters.searchShort")} />
        </div>
        <FiltersDialog
          active={active}
          total={props.total}
          onClear={props.clear}
          showLabel={t("tracking.filters.show", { count: props.total ?? 0 })}
        >
          <div className="grid gap-3 [&>*]:w-full">
            <TrackingFilters search={props.search} set={props.set} />
          </div>
        </FiltersDialog>
      </div>
    );
  }
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5">
      <div className="min-w-64 flex-1">
        <SearchBox {...props} label={t("tracking.filters.search")} />
      </div>
      <TrackingFilters search={props.search} set={props.set} />
      {(active > 0 || props.search.q) && (
        <Button variant="ghost" onClick={props.clear}>
          {t("tracking.filters.clear")}
        </Button>
      )}
    </div>
  );
}
