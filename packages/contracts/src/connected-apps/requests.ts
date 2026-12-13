import { z } from "zod";
import { pageQuerySchema } from "../shared/paging";

export const applicationId = z.string().min(1).max(100);

export const pilotDecision = z.strictObject({
  decision: z.enum(["allow", "deny"]),
  ticket: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
export type PilotDecision = z.infer<typeof pilotDecision>;

export const connectionQuery = pageQuerySchema.pick({ page: true }).strict();
export type ConnectionQuery = z.infer<typeof connectionQuery>;

/** What the Director last saw, so a save made from a stale screen is refused. */
const revision = z.number().int().nonnegative();

export const connectionPolicyUpdate = z
  .strictObject({
    revision,
    staffEnabled: z.boolean(),
    applications: z
      .array(applicationId)
      .max(20)
      .refine((ids) => new Set(ids).size === ids.length, "Repeated application"),
  })
  .refine((policy) => !policy.staffEnabled || policy.applications.length > 0, {
    message: "Choose at least one application",
    path: ["applications"],
  });
export type ConnectionPolicyUpdate = z.infer<typeof connectionPolicyUpdate>;

export const staffConnectionQuery = connectionQuery.extend({
  userId: z.uuid().optional(),
  applicationId: applicationId.optional(),
});
export type StaffConnectionQuery = z.infer<typeof staffConnectionQuery>;

// Every bulk disconnect names its target; a missing one can never mean everyone.
export const bulkDisconnect = z.discriminatedUnion("target", [
  z.strictObject({ target: z.literal("person"), userId: z.uuid(), revision }),
  z.strictObject({ target: z.literal("application"), applicationId, revision }),
  z.strictObject({ target: z.literal("everyone"), revision }),
]);
export type BulkDisconnect = z.infer<typeof bulkDisconnect>;
