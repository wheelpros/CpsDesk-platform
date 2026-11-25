import { queryOptions, useQuery } from "@tanstack/react-query";
import type { ShellCounts } from "@cpsdesk/contracts";
import { meQuery } from "@/features/auth/use-session";
import { shellApi } from "@/app/shell/shell-api";

/** How often the shell checks the session and the menu counts while it is open. */
const REFRESH_MS = 60_000;

export const shellCountsQuery = queryOptions({
  queryKey: ["shell-counts"],
  queryFn: shellApi.counts,
  staleTime: REFRESH_MS,
});

/** The menu's badge numbers, refreshed every minute and whenever the window regains focus. */
export function useShellCounts(): ShellCounts {
  const counts = useQuery({
    ...shellCountsQuery,
    refetchInterval: REFRESH_MS,
    refetchOnWindowFocus: "always",
  });
  return counts.data ?? {};
}

/**
 * Keeps the session fresh on the same rhythm, so a permission the Director
 * changed (or a session that ended) shows without a reload.
 */
export function useSessionRefresh() {
  useQuery({ ...meQuery, refetchInterval: REFRESH_MS, refetchOnWindowFocus: "always" });
}
