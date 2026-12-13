/* What the Director's Settings page sends. */
import { z } from "zod";
import { timeZoneSchema } from "../../shared/time-zone";

export const setTimeZoneSchema = z.object({ timeZone: timeZoneSchema });
export type SetTimeZone = z.infer<typeof setTimeZoneSchema>;
