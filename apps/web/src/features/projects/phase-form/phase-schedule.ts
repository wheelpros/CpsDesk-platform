import type { PhaseVisibility } from "@cpsdesk/contracts";

/**
 * What saving will make of the phase, the rule the API applies: a date or
 * Publish immediately publishes it, neither keeps it a draft, and a date
 * still to come holds it back from the client until then.
 */
export function visibilityOf(
  date: string | null,
  publishNow: boolean,
  today: string,
): PhaseVisibility {
  if (!date && !publishNow) return "draft";
  if (date && date > today) return "scheduled";
  return "published";
}

/** The save button says what will happen. */
export function saveLabelOf(editing: boolean, visibility: PhaseVisibility): string {
  if (editing) return "projects.phaseForm.update";
  if (visibility === "draft") return "projects.phaseForm.saveDraft";
  if (visibility === "scheduled") return "projects.phaseForm.schedule";
  return "projects.phaseForm.publish";
}
