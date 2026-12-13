import { agencyTimeZoneSchema, type AgencyTimeZone } from "@cpsdesk/contracts";
import { queryOptions } from "@tanstack/react-query";
import { request, send } from "@/shared/lib/api";

const TIME_ZONE = "/settings/time-zone";

/** The zone the agency's day follows. */
export const timeZoneApi = {
  timeZone: (): Promise<AgencyTimeZone> => request(agencyTimeZoneSchema, TIME_ZONE),
  chooseTimeZone: (timeZone: string): Promise<AgencyTimeZone> =>
    request(agencyTimeZoneSchema, TIME_ZONE, send("PUT", { timeZone })),
  detectTimeZone: (timeZone: string): Promise<AgencyTimeZone> =>
    request(agencyTimeZoneSchema, `${TIME_ZONE}/detected`, send("POST", { timeZone })),
};

export const timeZoneQuery = queryOptions({
  queryKey: ["settings", "time-zone"],
  queryFn: timeZoneApi.timeZone,
  staleTime: Infinity,
});
