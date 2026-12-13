import { STAFF_STATUSES, type StaffRoleName } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { FilterSelect } from "@/shared/ui/filter-select";
import { SettledSearch } from "@/shared/ui/filters/settled-search";
import { staffOptionsQuery, type StaffFilters } from "../staff-api";

const ROLES: readonly StaffRoleName[] = ["director", "admin", "super_admin", "account_manager"];
const SELECT = "h-11 w-full";

interface StaffFilterBarProps {
  filters: StaffFilters;
  onChange: (filters: StaffFilters) => void;
}

export function StaffFilterBar({ filters, onChange }: StaffFilterBarProps) {
  const { t } = useTranslation();
  const options = useQuery(staffOptionsQuery);
  const search = useCallback(
    (value: string | undefined) => onChange({ ...filters, search: value }),
    [filters, onChange],
  );
  return (
    <div className="grid gap-2.5 border-b border-line px-4 py-3.5 tablet:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,11rem))] tablet:px-6">
      <SettledSearch value={filters.search} onChange={search} label={t("settings.staff.search")} />
      <FilterSelect
        label={t("settings.staff.filters.role")}
        allLabel={t("settings.staff.filters.allRoles")}
        options={ROLES.map((role) => ({ value: role, label: t(`roles.${role}`) }))}
        value={filters.role ?? null}
        onChange={(role) => onChange({ ...filters, role: role ?? undefined })}
        className={SELECT}
      />
      <FilterSelect
        label={t("settings.staff.filters.department")}
        allLabel={t("settings.staff.filters.allDepartments")}
        options={(options.data?.departments ?? []).map((d) => ({ value: d.id, label: d.name }))}
        value={filters.departmentId ?? null}
        onChange={(departmentId) =>
          onChange({ ...filters, departmentId: departmentId ?? undefined })
        }
        className={SELECT}
      />
      <FilterSelect
        label={t("settings.staff.filters.status")}
        allLabel={t("settings.staff.filters.allStatuses")}
        options={STAFF_STATUSES.map((status) => ({
          value: status,
          label: t(`settings.staff.status.${status}`),
        }))}
        value={filters.status ?? null}
        onChange={(status) => onChange({ ...filters, status: status ?? undefined })}
        className={SELECT}
      />
    </div>
  );
}
