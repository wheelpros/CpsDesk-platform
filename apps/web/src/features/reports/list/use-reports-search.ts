import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";
import type { ReportsSearch, ReportTab } from "./reports-search";

/** The tab, page and filters in the address, and how to change them. */
export function useReportsSearch() {
  const search = useSearch({ from: "/app/activity-reports" });
  const navigate = useNavigate({ from: "/activity-reports" });
  /** Any change but paging goes back to page one. */
  const set = useCallback(
    (change: Partial<ReportsSearch>) =>
      void navigate({
        search: (current) => ({ ...current, ...change, page: undefined }),
        replace: true,
      }),
    [navigate],
  );
  return {
    search,
    set,
    setPage: (page: number) => void navigate({ search: (current) => ({ ...current, page }) }),
    /** A tab starts fresh, without the other's page and filters. */
    openTab: (tab: ReportTab) =>
      void navigate({ search: { tab: tab === "mine" ? undefined : tab } }),
    clear: () => void navigate({ search: ({ tab }) => ({ tab }), replace: true }),
  };
}
