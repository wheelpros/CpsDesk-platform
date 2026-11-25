import { z } from "zod";

export const agencyTimeZoneSchema = z.object({
  timeZone: z.string(),
  /** False while it is still the starting guess, so the Director's browser can settle it. */
  settled: z.boolean(),
});
export type AgencyTimeZone = z.infer<typeof agencyTimeZoneSchema>;
