import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useCan } from "@/features/auth/use-session";
import { browserZone } from "@/shared/lib/time/time-zones";
import { timeZoneApi, timeZoneQuery } from "./time-zone-api";

/**
 * Settles the agency's zone from the Director's browser the first time they
 * come in. A failure is left for their next visit; Settings can always fix it.
 */
export function useDetectTimeZone() {
  const queryClient = useQueryClient();
  const zone = useQuery({ ...timeZoneQuery, enabled: useCan()("settings.manage") });
  const { mutate } = useMutation({
    mutationFn: () => timeZoneApi.detectTimeZone(browserZone()),
    onSuccess: (next) => {
      queryClient.setQueryData(timeZoneQuery.queryKey, next);
      void queryClient.invalidateQueries();
    },
  });
  const unsettled = zone.data?.settled === false;
  useEffect(() => {
    if (unsettled) mutate();
  }, [unsettled, mutate]);
}
