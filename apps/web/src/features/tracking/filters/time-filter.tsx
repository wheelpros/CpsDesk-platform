import { useTranslation } from "react-i18next";
import { DatePicker } from "@/shared/ui/date-picker";
import { FilterSelect } from "@/shared/ui/filter-select";
import { timeOptions } from "./filter-options";
import type { TrackingSearch } from "./tracking-search";

interface TimeFilterProps {
  search: TrackingSearch;
  set: (change: Partial<TrackingSearch>) => void;
}

/** A range of days; a custom range adds from and to dates, which can't cross. */
export function TimeFilter({ search, set }: TimeFilterProps) {
  const { t } = useTranslation();
  const clearLabel = t("tracking.filters.clearDate");
  return (
    <>
      <FilterSelect
        label={t("tracking.filters.time")}
        allLabel={t("tracking.filters.anyTime")}
        options={timeOptions(t)}
        value={search.time ?? null}
        onChange={(time) => set({ time: time ?? undefined, from: undefined, to: undefined })}
      />
      {search.time === "custom" && (
        <>
          <DatePicker
            value={search.from ?? ""}
            onChange={(from) => set({ from: from || undefined })}
            placeholder={t("tracking.filters.from")}
            clearLabel={clearLabel}
            max={search.to}
          />
          <DatePicker
            value={search.to ?? ""}
            onChange={(to) => set({ to: to || undefined })}
            placeholder={t("tracking.filters.to")}
            clearLabel={clearLabel}
            min={search.from}
          />
        </>
      )}
    </>
  );
}
