import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { STATUS_DOT } from "../status-tone";
import type { FilterCounts, StatusFilter } from "./task-list";

const FILTERS: readonly StatusFilter[] = ["all", "todo", "in_progress", "done"];

interface StatusChipsProps {
  value: StatusFilter;
  onChange: (filter: StatusFilter) => void;
  counts: FilterCounts;
}

/** All, New, In progress, Done: toggle buttons, each with how many it holds. */
export function StatusChips({ value, onChange, counts }: StatusChipsProps) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("dashboard.filters.label")} className="flex flex-wrap gap-1.5">
      {FILTERS.map((filter) => {
        const pressed = filter === value;
        return (
          <button
            key={filter}
            type="button"
            aria-pressed={pressed}
            onClick={() => onChange(filter)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-focus/30",
              pressed
                ? "border-brand bg-brand text-brand-ink"
                : "border-line bg-surface text-ink hover:bg-nav-hover",
            )}
          >
            {filter !== "all" && (
              <span aria-hidden className={cn("size-2 rounded-full", STATUS_DOT[filter])} />
            )}
            {t(filter === "all" ? "dashboard.filters.all" : `dashboard.status.${filter}`)}
            <span className="tabular-nums">{counts[filter]}</span>
          </button>
        );
      })}
    </div>
  );
}
