import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { PROJECTS } from "./projects-queries";

/** Reloads projects and phases after a change, and any other list that shows them. */
export function useRefreshProjects(alsoRefresh?: QueryKey) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: PROJECTS }),
      alsoRefresh && queryClient.invalidateQueries({ queryKey: alsoRefresh }),
    ]);
}
