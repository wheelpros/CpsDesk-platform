import { useQueryClient } from "@tanstack/react-query";
import { shellCountsQuery } from "@/app/shell/shell-queries";

/** Every list of the desk is kept under this key. */
export const DESK_KEY = "sales";

/** After any change. A demo and the request it was made for show in both lists, and the navbar counts them. */
export function useDeskRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: [DESK_KEY] }),
      queryClient.invalidateQueries({ queryKey: shellCountsQuery.queryKey }),
    ]);
}
