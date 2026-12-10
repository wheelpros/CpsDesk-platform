import { AUDIT_AREAS, type AuditQuery } from "@cpsdesk/contracts";
import { z } from "zod";

export const TIME_RANGES = ["today", "week", "month", "custom"] as const;
export type TimeRange = (typeof TIME_RANGES)[number];
export const VIAS = ["browser", "ai", "system"] as const;

/** Tracking's filters as they sit in the address, so a reload or a shared link keeps them. */
export const trackingSearchSchema = z.object({
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  q: z.string().max(100).optional().catch(undefined),
  person: z.uuid().optional().catch(undefined),
  area: z.enum(AUDIT_AREAS).optional().catch(undefined),
  client: z.uuid().optional().catch(undefined),
  via: z.enum(VIAS).optional().catch(undefined),
  time: z.enum(TIME_RANGES).optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
});
export type TrackingSearch = z.infer<typeof trackingSearchSchema>;

/** The filters a person can switch on, which the phone's badge counts. */
export const FILTER_KEYS = ["person", "area", "client", "via", "time"] as const;

export const activeFilters = (search: TrackingSearch) =>
  FILTER_KEYS.filter((key) => search[key] !== undefined).length;

/** A calendar day some days before another, both YYYY-MM-DD. */
export function daysBefore(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

/** The first and last day a time range covers, counting today. */
function daysOf(search: TrackingSearch, today: string): { from?: string; to?: string } {
  switch (search.time) {
    case "today":
      return { from: today, to: today };
    case "week":
      return { from: daysBefore(today, 6), to: today };
    case "month":
      return { from: daysBefore(today, 29), to: today };
    case "custom":
      return { from: search.from, to: search.to };
    default:
      return {};
  }
}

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
