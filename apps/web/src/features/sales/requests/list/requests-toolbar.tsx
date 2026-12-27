import {
  DEMO_REQUEST_STATUSES,
  type DemoRequestPage,
  type DemoRequestStatus,
} from "@cpsdesk/contracts";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { SettledSearch } from "@/shared/ui/filters/settled-search";
import type { RequestsSearch } from "../requests-search";

interface RequestsToolbarProps {
  search: RequestsSearch;
  set: (change: Partial<RequestsSearch>) => void;
  counts: DemoRequestPage["counts"] | undefined;
}

/** One status or all of them, each with how many it holds, and a search beside them. */
export function RequestsToolbar({ search, set, counts }: RequestsToolbarProps) {
  const { t } = useTranslation();
  const find = useCallback((q: string | undefined) => set({ q }), [set]);
  const all = counts && Object.values(counts).reduce((sum, count) => sum + count, 0);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-3">
      <div
        role="group"
        aria-label={t("sales.requests.columns.status")}
        className="flex flex-wrap gap-x-6 tablet:gap-x-7"
      >
        <StatusFilter value={undefined} count={all} current={search.status} set={set} />
        {DEMO_REQUEST_STATUSES.map((status) => (
          <StatusFilter
            key={status}
            value={status}
            count={counts?.[status]}
            current={search.status}
            set={set}
          />
        ))}
      </div>
      <div className="w-full tablet:w-70">
        <SettledSearch value={search.q} onChange={find} label={t("sales.requests.search")} />
      </div>
    </div>
  );
}

interface StatusFilterProps extends Pick<RequestsToolbarProps, "set"> {
  value: DemoRequestStatus | undefined;
  count: number | undefined;
  current: DemoRequestStatus | undefined;
}

function StatusFilter({ value, count, current, set }: StatusFilterProps) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-pressed={value === current}
      onClick={() => set({ status: value })}
      className="flex min-h-11 items-center gap-1.5 border-b-2 border-transparent pt-1 font-heading text-sm font-semibold text-ink-muted hover:border-line aria-pressed:border-accent aria-pressed:text-ink"
    >
      {t(value ? `sales.requests.status.${value}` : "sales.requests.all")}
      <span className="tabular-nums">{count}</span>
    </button>
  );
}
