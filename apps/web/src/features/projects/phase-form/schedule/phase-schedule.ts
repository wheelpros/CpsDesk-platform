import type { PhaseVisibility } from "@cpsdesk/contracts";

/** What a save does: keep the phase a draft, or publish it, now or on its date. */
export type SaveIntent = "draft" | "publish";

/**
 * Where the phase will stand once saved this way, the rule the API applies:
 * a draft stays hidden, and a date still to come holds a published phase
 * back from the client until then.
 */
export function visibilityAfterSave(
  date: string,
  intent: SaveIntent,
  today: string,
): PhaseVisibility {
  if (intent === "draft") return "draft";
  return date && date > today ? "scheduled" : "published";
}

/** The publish button says what will happen: schedule, publish, or keep a live phase live. */
export function publishLabelOf(live: boolean, target: PhaseVisibility): string {
  if (target === "scheduled") return "projects.phaseForm.schedule";
  return live ? "projects.phaseForm.saveChanges" : "projects.phaseForm.publish";
}
