import { z } from "zod";
import { timeZoneSchema } from "../shared/time-zone";
import { AUDIT_AREAS } from "./areas";

const day = z.iso.date();

/**
 * Tracking's filters. from/to are whole days, inclusive, in the viewer's time
 * zone (tz), or the agency's when left out. A malformed page is the first
 * page; a malformed filter is refused.
 */
export const auditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).catch(1),
  person: z.uuid().optional(),
  area: z.enum(AUDIT_AREAS).optional(),
  client: z.uuid().optional(),
  via: z.enum(["browser", "ai", "system"]).optional(),
  from: day.optional(),
  to: day.optional(),
  tz: timeZoneSchema.optional(),
  q: z.string().trim().max(100).optional(),
});
export type AuditQuery = z.infer<typeof auditQuerySchema>;
