import { MY_TASK_TYPES, type MyTaskType } from "@cpsdesk/contracts";
import { useTranslation } from "react-i18next";
import { FilterSelect } from "@/shared/ui/filter-select";

export interface TaskTypeFilterProps {
  value: MyTaskType | null;
  onChange: (type: MyTaskType | null) => void;
}

/** The kinds of work, beside the status filter. */
export function TaskTypeFilter({ value, onChange }: TaskTypeFilterProps) {
  const { t } = useTranslation();
  return (
    <FilterSelect
      label={t("dashboard.filters.type")}
      allLabel={t("dashboard.filters.anyType")}
      value={value}
      onChange={onChange}
      options={MY_TASK_TYPES.map((type) => ({ value: type, label: t(`dashboard.type.${type}`) }))}
    />
  );
}
