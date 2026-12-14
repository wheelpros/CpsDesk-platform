import { z } from "zod";
import { pageOf, pageQuerySchema } from "../shared/paging";

export const callOutcome = z.enum([
  "success",
  "denied",
  "failed",
  "limited",
  "timeout",
  "cancelled",
]);
export type CallOutcome = z.infer<typeof callOutcome>;
export const activityQuery = z.strictObject({
  page: pageQuerySchema.shape.page,
  applicationId: z.string().max(100).optional(),
  module: z.enum(["identity", "unknown"]).optional(),
  actor: z.string().trim().max(150).optional(),
  outcome: callOutcome.optional(),
  operation: z.enum(["whoami", "unknown"]).optional(),
  day: z.iso.date().optional(),
});
export type ActivityQuery = z.infer<typeof activityQuery>;
export const activityPage = pageOf(
  z.strictObject({
    id: z.uuid(),
    actorName: z.string().nullable(),
    application: z.string().nullable(),
    operation: z.string(),
    outcome: callOutcome,
    durationMs: z.number().int().nonnegative(),
    createdAt: z.iso.datetime(),
  }),
);
export type ActivityPage = z.infer<typeof activityPage>;
