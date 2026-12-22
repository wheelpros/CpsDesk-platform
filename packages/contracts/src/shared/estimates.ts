import { z } from "zod";

/** What the database's integer column holds. */
export const ESTIMATE_MAX_MINUTES = 2147483647;
export const estimateMinutesSchema = z.int().positive().max(ESTIMATE_MAX_MINUTES);

/** The time someone gave their part of a post or a phase, and whether they were asked for it. */
export const estimateFields = {
  requireEstimate: z.boolean(),
  estimateMinutes: z.int().positive().nullable(),
};
export interface EstimatedPart {
  requireEstimate: boolean;
  estimateMinutes: number | null;
}

/** A requested estimate comes before the work starts, or is finished without being started. */
export function needsEstimate(part: EstimatedPart, next: "todo" | "in_progress" | "done") {
  return next !== "todo" && part.requireEstimate && part.estimateMinutes === null;
}

/** The estimates of several people together, and how many were asked but haven't answered. */
export const estimateTotalSchema = z.strictObject({
  minutes: z.int().nonnegative(),
  missing: z.int().nonnegative(),
});
export type EstimateTotal = z.infer<typeof estimateTotalSchema>;
