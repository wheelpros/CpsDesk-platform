import { useQueryClient } from "@tanstack/react-query";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { REPORTS } from "../reports-queries";

/** After a change that moves a report along: the lists, the report and the menu's count. */
export function useRefreshReports() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: REPORTS }),
      queryClient.invalidateQueries({ queryKey: shellCountsQuery.queryKey }),
    ]);
}
