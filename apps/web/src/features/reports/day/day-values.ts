import { REPORT_CHALLENGE_PRIORITIES, type ActivityReport } from "@cpsdesk/contracts";
import { z } from "zod";

export const dayFields = z.object({
  outstanding: z.string(),
  priorities: z.string(),
  challenges: z.string(),
  challengePriority: z.enum(REPORT_CHALLENGE_PRIORITIES).nullable(),
});
export type DayValues = z.infer<typeof dayFields>;

/** The written answers, in the order they are asked. */
export const DAY_QUESTIONS = ["outstanding", "priorities", "challenges"] as const;
export type DayQuestion = (typeof DAY_QUESTIONS)[number];

export const dayValuesOf = (day?: ActivityReport["endOfDay"]): DayValues => ({
  outstanding: day?.outstanding ?? "",
  priorities: day?.priorities ?? "",
  challenges: day?.challenges ?? "",
  challengePriority: day?.challengePriority ?? null,
});

/** A challenge can't be sent without saying how pressing it is. */
export const lacksPriority = (day: Pick<DayValues, "challenges" | "challengePriority">) =>
  Boolean(day.challenges.trim()) && !day.challengePriority;
