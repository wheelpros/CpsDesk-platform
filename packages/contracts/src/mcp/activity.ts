import { z } from "zod";
import { accessScope } from "../connected-apps/access";
import { changeNames } from "./changes";
import { readNames } from "./reads";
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
export const publicInquiryAreas = {
  get_inquiry: "inquiries:read",
  answer_inquiry: "inquiries:read",
  prepare_inquiry_submission: "inquiries:write",
  submit_inquiry_response: "inquiries:write",
} as const;
export const publicInquiryOperations = Object.keys(
  publicInquiryAreas,
) as (keyof typeof publicInquiryAreas)[];
export const activityQuery = z.strictObject({
  page: pageQuerySchema.shape.page,
  applicationId: z.string().max(100).optional(),
  module: z.union([z.enum(["identity", "unknown"]), accessScope]).optional(),
  actor: z.string().trim().max(150).optional(),
  outcome: callOutcome.optional(),
  operation: z
    .enum([
      "whoami",
      "unknown",
      ...readNames,
      ...changeNames,
      "confirm_change",
      ...publicInquiryOperations,
    ])
    .optional(),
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
