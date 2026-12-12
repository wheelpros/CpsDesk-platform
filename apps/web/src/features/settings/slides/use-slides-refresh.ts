import { useQueryClient } from "@tanstack/react-query";
import { AGENCY_SLIDES_KEY } from "@/shared/agency/agency-context";
import { slidesQuery } from "./slides-api";

/** After a change: this list, and the sign-in page's copy, which outlives signing out. */
export function useSlidesRefresh() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: slidesQuery.queryKey });
    void queryClient.invalidateQueries({ queryKey: AGENCY_SLIDES_KEY });
  };
}
