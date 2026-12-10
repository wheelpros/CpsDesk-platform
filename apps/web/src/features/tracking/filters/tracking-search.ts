import { AUDIT_AREAS, type AuditQuery } from "@cpsdesk/contracts";
import { z } from "zod";
import { daysOf, timeSearch } from "@/shared/ui/filters/time-range";

export const VIAS = ["browser", "ai", "system"] as const;

/** Tracking's filters as they sit in the address, so a reload or a shared link keeps them. */
export const trackingSearchSchema = z.object({
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  q: z.string().max(100).optional().catch(undefined),
  person: z.uuid().optional().catch(undefined),
  area: z.enum(AUDIT_AREAS).optional().catch(undefined),
  client: z.uuid().optional().catch(undefined),
  via: z.enum(VIAS).optional().catch(undefined),
  ...timeSearch,
});
export type TrackingSearch = z.infer<typeof trackingSearchSchema>;

/** The filters a person can switch on, which the phone's badge counts. */
export const FILTER_KEYS = ["person", "area", "client", "via", "time"] as const;

export const activeFilters = (search: TrackingSearch) =>
  FILTER_KEYS.filter((key) => search[key] !== undefined).length;

/** What the API is asked for the filters in the address, days in the viewer's time zone. */
export function auditQueryOf(search: TrackingSearch, today: string, timeZone: string): AuditQuery {
  const q = search.q?.trim();
  return {
    page: search.page ?? 1,
    q: q || undefined,
    person: search.person,
    area: search.area,
    client: search.client,
    via: search.via,
    ...daysOf(search, today),
    tz: timeZone,
  };
}
