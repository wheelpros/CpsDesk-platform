import { ASSIGNMENT_STATUSES, type AssignmentStatus } from "@cpsdesk/contracts";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { FilterSelect, type FilterOption } from "@/shared/ui/filter-select";
import { Input } from "@/shared/ui/input";
import type { FilterCounts } from "./task-list";

interface TaskToolbarProps {
  /** The panel's heading, at the start of the row. */
  title: ReactNode;
  typed: string;
  onSearch: (value: string) => void;
  status: AssignmentStatus | null;
  onStatus: (status: AssignmentStatus | null) => void;
  counts: FilterCounts;
  /** More filters after Status, such as Type or Person. */
  children?: ReactNode;
  isFiltered: boolean;
  onClear: () => void;
}

/**
 * A task panel's top row: its title at the start, then a compact search
 * beside the filters at the end. On a desktop they share one line; on a
 * phone each takes its own.
 */
export function TaskToolbar(props: TaskToolbarProps) {
  const { title, typed, onSearch, status, onStatus, counts, children, isFiltered, onClear } = props;
  const { t } = useTranslation();
  return (
    <div className="grid gap-3 border-b border-line px-4 py-3.5 tablet:px-6 wide:flex wide:items-center">
      <div className="shrink-0">{title}</div>
      <div className="wide:ms-auto wide:w-64">
        <Input
          type="search"
          icon={Search}
          dir="auto"
          value={typed}
          onChange={(event) => onSearch(event.target.value)}
          placeholder={t("dashboard.filters.search")}
          aria-label={t("dashboard.filters.search")}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          label={t("dashboard.filters.status")}
          allLabel={t("dashboard.filters.anyStatus")}
          value={status}
          onChange={onStatus}
          options={ASSIGNMENT_STATUSES.map((value): FilterOption<AssignmentStatus> => ({
            value,
            label: t(`dashboard.status.${value}`),
            count: counts[value],
          }))}
        />
        {children}
        {isFiltered && (
          <Button variant="ghost" onClick={onClear}>
            {t("dashboard.filters.clear")}
          </Button>
        )}
      </div>
    </div>
  );
}
