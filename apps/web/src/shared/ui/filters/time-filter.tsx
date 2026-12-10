import { useTranslation } from "react-i18next";
import { DatePicker } from "@/shared/ui/date-picker";
import { FilterSelect } from "@/shared/ui/filter-select";
import { TIME_RANGES, type TimeSearch } from "./time-range";

interface TimeFilterProps {
  search: TimeSearch;
  set: (change: Partial<TimeSearch>) => void;
}

/** A range of days; a custom range adds from and to dates, which can't cross. */
export function TimeFilter({ search, set }: TimeFilterProps) {
  const { t } = useTranslation();
  const clearLabel = t("shared.time.clearDate");
  return (
    <>
      <FilterSelect
        label={t("shared.time.label")}
        allLabel={t("shared.time.anyTime")}
        options={TIME_RANGES.map((range) => ({
          value: range,
          label: t(`shared.time.ranges.${range}`),
        }))}
        value={search.time ?? null}
        onChange={(time) => set({ time: time ?? undefined, from: undefined, to: undefined })}
      />
      {search.time === "custom" && (
        <>
          <DatePicker
            value={search.from ?? ""}
            onChange={(from) => set({ from: from || undefined })}
            placeholder={t("shared.time.from")}
            clearLabel={clearLabel}
            max={search.to}
          />
          <DatePicker
            value={search.to ?? ""}
            onChange={(to) => set({ to: to || undefined })}
            placeholder={t("shared.time.to")}
            clearLabel={clearLabel}
            min={search.from}
          />
        </>
      )}
    </>
  );
}
