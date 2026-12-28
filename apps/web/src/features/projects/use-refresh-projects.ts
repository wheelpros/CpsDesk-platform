import { useQueryClient } from "@tanstack/react-query";
import { PROJECTS } from "./projects-queries";

/** Reloads projects and phases after a change. */
export function useRefreshProjects() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: PROJECTS });
}
