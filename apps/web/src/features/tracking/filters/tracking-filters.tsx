import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { DatePicker } from "@/shared/ui/date-picker";
import { FilterSelect } from "@/shared/ui/filter-select";
import { trackingFiltersQuery } from "../tracking-queries";
import { areaOptions, personOptions, timeOptions, viaOptions } from "./filter-options";
import { RecordFilter } from "./record-filter";
import type { TrackingSearch } from "./tracking-search";

interface TrackingFiltersProps {
  search: TrackingSearch;
  set: (change: Partial<TrackingSearch>) => void;
}

/** Person, area, client, how it was made and time, with dates when the range is custom. */
export function TrackingFilters({ search, set }: TrackingFiltersProps) {
  const { t } = useTranslation();
  const options = useQuery(trackingFiltersQuery).data;
  return (
    <>
      <RecordFilter
        label={t("tracking.filters.person")}
        anyLabel={t("tracking.filters.anyone")}
        searchLabel={t("tracking.filters.searchPeople")}
        emptyText={t("tracking.filters.noPeople")}
        options={personOptions(options?.people ?? [], t)}
        value={search.person}
        onChange={(person) => set({ person })}
      />
      <FilterSelect
        label={t("tracking.filters.area")}
        allLabel={t("tracking.filters.allAreas")}
        options={areaOptions(t)}
        value={search.area ?? null}
        onChange={(area) => set({ area: area ?? undefined })}
      />
      <RecordFilter
        label={t("tracking.filters.client")}
        anyLabel={t("tracking.filters.allClients")}
        searchLabel={t("tracking.filters.searchClients")}
        emptyText={t("tracking.filters.noClients")}
        options={(options?.clients ?? []).map((c) => ({ value: c.id, label: c.name }))}
        value={search.client}
        onChange={(client) => set({ client })}
      />
      <FilterSelect
        label={t("tracking.filters.via")}
        allLabel={t("tracking.filters.anyWay")}
        options={viaOptions(t)}
        value={search.via ?? null}
        onChange={(via) => set({ via: via ?? undefined })}
      />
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
            clearLabel={t("tracking.filters.clearDate")}
            max={search.to}
          />
          <DatePicker
            value={search.to ?? ""}
            onChange={(to) => set({ to: to || undefined })}
            placeholder={t("tracking.filters.to")}
            clearLabel={t("tracking.filters.clearDate")}
            min={search.from}
          />
        </>
      )}
    </>
  );
}
