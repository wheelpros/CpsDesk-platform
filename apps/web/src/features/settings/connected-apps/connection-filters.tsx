import type { ConnectionPolicy } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { Combobox } from "@/shared/ui/combobox";
import { FilterSelect } from "@/shared/ui/filter-select";

export interface Filters {
  userId?: string;
  applicationId?: string;
}

interface ConnectionFiltersProps {
  policy: ConnectionPolicy;
  filters: Filters;
  onChange: (filters: Filters) => void;
}

const ANYONE = "anyone";

export function ConnectionFilters({ policy, filters, onChange }: ConnectionFiltersProps) {
  const { t } = useTranslation();
  const person = policy.people.find((entry) => entry.id === filters.userId);
  const options = [
    { value: ANYONE, label: t("connectedApps.director.anyone") },
    ...policy.people.map((entry) => ({ value: entry.id, label: entry.name })),
  ];
  return (
    <div className="flex flex-col gap-3 px-4 pb-3 tablet:flex-row tablet:px-6">
      <Combobox
        className="tablet:w-64"
        options={options}
        placeholder={person?.name ?? t("connectedApps.director.anyone")}
        label={t("connectedApps.director.person")}
        searchPlaceholder={t("connectedApps.director.searchPeople")}
        emptyText={t("connectedApps.director.noPeople")}
        onSelect={({ value }) =>
          onChange({ ...filters, userId: value === ANYONE ? undefined : value })
        }
      />
      <FilterSelect
        label={t("connectedApps.director.app")}
        allLabel={t("connectedApps.director.allApps")}
        options={policy.applications.map((app) => ({ value: app.id, label: app.name }))}
        value={filters.applicationId ?? null}
        onChange={(applicationId) =>
          onChange({ ...filters, applicationId: applicationId ?? undefined })
        }
      />
    </div>
  );
}
