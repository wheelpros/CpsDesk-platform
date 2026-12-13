import { z } from "zod";

export const pilotDecision = z.strictObject({
  decision: z.enum(["allow", "deny"]),
  ticket: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
export type PilotDecision = z.infer<typeof pilotDecision>;
