import { z } from "zod";
import { pageQuerySchema } from "../shared/paging";
import { accessScope, accessScopes } from "./access";

export const applicationId = z.string().min(1).max(100);

export const pilotDecision = z.strictObject({
  decision: z.enum(["allow", "deny"]),
  ticket: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  /** The ticked areas. A form posts nothing for none and a single value for one. */
  access: z.union([accessScopes, accessScope.transform((scope) => [scope])]).default([]),
});
export type PilotDecision = z.infer<typeof pilotDecision>;

export const connectionQuery = pageQuerySchema.pick({ page: true }).strict();
export type ConnectionQuery = z.infer<typeof connectionQuery>;

/** What the Director last saw, so a save made from a stale screen is refused. */
const revision = z.number().int().nonnegative();

/** An app staff may connect, and the most it may be given. Identity comes with every app. */
export const allowedApplication = z.strictObject({ id: applicationId, access: accessScopes });
export type AllowedApplication = z.infer<typeof allowedApplication>;

const uniqueApps = (apps: { id: string }[]) =>
  new Set(apps.map((app) => app.id)).size === apps.length;

/** Stored OAuth approvals never contain the Director form's method selection. */
export const allowedApplications = z
  .array(allowedApplication)
  .max(20)
  .refine(uniqueApps, "Repeated application");

const platformChoice = allowedApplication.extend({
  /**
   * Required when the directory is available. Single edits the one method already approved.
   * Preserve keeps an existing split approval intact.
   */
  methods: z.enum(["both", "single", "preserve"]).optional(),
});

export const connectionPolicyUpdate = z
  .strictObject({
    revision,
    staffEnabled: z.boolean(),
    clientsEnabled: z.boolean().optional(),
    applications: z.array(platformChoice).max(20).refine(uniqueApps, "Repeated application"),
  })
  .refine(
    (policy) => (!policy.staffEnabled && !policy.clientsEnabled) || policy.applications.length > 0,
    {
      message: "Choose at least one application",
      path: ["applications"],
    },
  );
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
