import { z } from "zod";

export const TIME_RANGES = ["today", "week", "month", "custom"] as const;

/** A time filter as it sits in a page's address. The dates count only for a custom range. */
export const timeSearch = {
  time: z.enum(TIME_RANGES).optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
};
export type TimeSearch = z.infer<z.ZodObject<typeof timeSearch>>;

/** A calendar day some days before another, both YYYY-MM-DD. */
export function daysBefore(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

/** The first and last day a time range covers, counting today. */
export function daysOf(search: TimeSearch, today: string): { from?: string; to?: string } {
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
