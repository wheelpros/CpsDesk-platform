import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { FilterSelect } from "@/shared/ui/filter-select";
import { RecordFilter } from "@/shared/ui/filters/record-filter";
import { TimeFilter } from "@/shared/ui/filters/time-filter";
import { trackingFiltersQuery } from "../tracking-queries";
import { areaOptions, personOptions, viaOptions } from "./filter-options";
import type { TrackingSearch } from "./tracking-search";

interface TrackingFiltersProps {
  search: TrackingSearch;
  set: (change: Partial<TrackingSearch>) => void;
}

/** Person, area, client, how it was made and time. */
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
      <TimeFilter search={search} set={set} />
    </>
  );
}
