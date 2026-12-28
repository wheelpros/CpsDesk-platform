import { needsEstimate, type AssignmentStatus, type EstimatedPart } from "@cpsdesk/contracts";
import { z } from "zod";
import { estimateFromFields } from "./estimate-duration";

/** An estimate as its two fields hold it. */
export const estimateForm = z.object({ hours: z.string(), minutes: z.string() });
export type EstimateValue = z.infer<typeof estimateForm>;

/** Someone's part as it was saved. */
export interface EstimatedWork extends EstimatedPart {
  status: AssignmentStatus;
}

/** Whether to show someone their estimate. Finishing settles it, unless one is still owed. */
export const asksEstimate = (part: EstimatedWork, next: AssignmentStatus) =>
  (part.requireEstimate || part.estimateMinutes !== null) &&
  (part.status !== "done" || next !== "done" || needsEstimate(part, next));

/** What is wrong with it. An estimate belongs to work that has started, so To do needs none. */
export function estimateProblem(
  part: EstimatedWork,
  next: AssignmentStatus,
  value: EstimateValue,
): string | null {
  if (next === "todo" || !asksEstimate(part, next)) return null;
  return estimateFromFields(value.hours, value.minutes) === null ? "estimates.invalid" : null;
}

/** The minutes to send; none where no estimate is asked for. */
export function estimateToSave(
  part: EstimatedWork,
  next: AssignmentStatus,
  value: EstimateValue,
): number | undefined {
  if (next === "todo" || !asksEstimate(part, next)) return undefined;
  return estimateFromFields(value.hours, value.minutes) ?? undefined;
}
