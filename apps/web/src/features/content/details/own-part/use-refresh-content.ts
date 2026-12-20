import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { CONTENT } from "../../content-queries";

/** Reloads the posts after a change, and any other list that shows them. */
export function useRefreshContent(alsoRefresh?: QueryKey) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: CONTENT }),
      alsoRefresh && queryClient.invalidateQueries({ queryKey: alsoRefresh }),
    ]);
}
