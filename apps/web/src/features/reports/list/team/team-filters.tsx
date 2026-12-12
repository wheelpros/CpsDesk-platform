import { REPORT_STAGES, REPORT_STATUS_FILTERS, type ReportOptions } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FilterSelect } from "@/shared/ui/filter-select";
import { RecordFilter } from "@/shared/ui/filters/record-filter";
import { TimeFilter } from "@/shared/ui/filters/time-filter";
import type { ReportsSearch } from "../reports-search";

interface TeamFiltersProps {
  people: ReportOptions["people"];
  search: ReportsSearch;
  set: (change: Partial<ReportsSearch>) => void;
}

const isStage = (status: string) => (REPORT_STAGES as readonly string[]).includes(status);

/** Person, status and time. */
export function TeamFilters({ people, search, set }: TeamFiltersProps) {
  const { t } = useTranslation();
  return (
    <>
      <RecordFilter
        label={t("reports.filters.person")}
        anyLabel={t("reports.filters.everyone")}
        searchLabel={t("reports.filters.searchPeople")}
        emptyText={t("reports.filters.noPeople")}
        options={people.map((person) => ({
          value: person.id,
          label: person.name,
          hint: t(`roles.${person.role}`),
        }))}
        value={search.person}
        onChange={(person) => set({ person })}
      />
      <FilterSelect
        label={t("reports.filters.status")}
        allLabel={t("reports.filters.anyStatus")}
        options={REPORT_STATUS_FILTERS.map((status) => ({
          value: status,
          label: t(`reports.${isStage(status) ? "stage" : "statusFilter"}.${status}`),
        }))}
        value={search.status ?? null}
        onChange={(status) => set({ status: status ?? undefined })}
      />
      <TimeFilter search={search} set={set} />
    </>
  );
}
