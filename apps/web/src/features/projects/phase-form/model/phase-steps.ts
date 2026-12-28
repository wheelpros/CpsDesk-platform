import type { PhaseFormValues } from "./phase-form-schema";

/** The form's steps, in order: what the client sees, the team's part, then publishing. */
export const PHASE_STEPS = ["details", "team", "publish"] as const;
export type PhaseStep = (typeof PHASE_STEPS)[number];

export const PHASE_STEP_FIELDS: Record<PhaseStep, readonly (keyof PhaseFormValues)[]> = {
  details: ["title", "link", "description"],
  team: ["teammates", "own", "priority", "dueDate", "notes"],
  publish: ["date", "time", "ask"],
};
