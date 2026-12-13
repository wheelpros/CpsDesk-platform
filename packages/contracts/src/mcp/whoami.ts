import { z } from "zod";

export const whoamiInput = z.strictObject({});
export const whoamiOutput = z.strictObject({
  agency: z.string().min(1).max(256),
  displayName: z.string().min(1).max(256),
  capabilities: z.tuple([z.literal("whoami")]),
});

export const pilotDecision = z.strictObject({
  decision: z.enum(["allow", "deny"]),
  ticket: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
export type PilotDecision = z.infer<typeof pilotDecision>;
