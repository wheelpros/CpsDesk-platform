import { staffRoleSchema, STAFF_STATUSES, type StaffFormOptions } from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import type { FilterOption } from "@/shared/ui/filter-select";
import type { StaffSearch } from "../../staff-search";

interface StaffFilter {
  key: string;
  label: string;
  allLabel: string;
  options: readonly FilterOption<string>[];
  value: string | null;
  onChange: (value: string | null) => void;
}

/** The three filters, drawn as drop-downs on a wide screen and as chips on a phone. */
export function staffFilters(
  t: TFunction,
  departments: StaffFormOptions["departments"],
  search: StaffSearch,
  set: (change: Partial<StaffSearch>) => void,
): StaffFilter[] {
  return [
    {
      key: "role",
      label: t("settings.staff.filters.role"),
      allLabel: t("settings.staff.filters.allRoles"),
      options: staffRoleSchema.options.map((role) => ({ value: role, label: t(`roles.${role}`) })),
      value: search.role ?? null,
      onChange: (role) => set({ role: staffRoleSchema.options.find((r) => r === role) }),
    },
    {
      key: "department",
      label: t("settings.staff.filters.department"),
      allLabel: t("settings.staff.filters.allDepartments"),
      options: departments.map((d) => ({ value: d.id, label: d.name })),
      value: search.department ?? null,
      onChange: (department) => set({ department: department ?? undefined }),
    },
    {
      key: "status",
      label: t("settings.staff.filters.status"),
      allLabel: t("settings.staff.filters.allStatuses"),
      options: STAFF_STATUSES.map((status) => ({
        value: status,
        label: t(`settings.staff.status.${status}`),
      })),
      value: search.status ?? null,
      onChange: (status) => set({ status: STAFF_STATUSES.find((s) => s === status) }),
    },
  ];
}
