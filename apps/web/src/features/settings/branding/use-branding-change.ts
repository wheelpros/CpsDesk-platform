import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Branding } from "@cpsdesk/contracts";
import { AGENCY_KEY } from "@/shared/agency/agency-context";
import { brandingQuery } from "./branding-api";

/** A branding change shows here at once, and across the portal once the agency reloads. */
export function useBrandingChange<T>(change: (input: T) => Promise<Branding>, onDone: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: (next) => {
      queryClient.setQueryData(brandingQuery.queryKey, next);
      void queryClient.invalidateQueries({ queryKey: AGENCY_KEY });
      onDone();
    },
  });
}
