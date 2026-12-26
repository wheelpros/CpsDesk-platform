/* When the client sees a post or a phase, by the rules the API applies. */

/** What a save does: keep it a draft, or publish it, now or on its date. */
export type SaveIntent = "draft" | "publish";

/** Where it stands with the client. */
export type Standing = "draft" | "scheduled" | "live";

/** The publish date and time as the form holds them; "" is none. */
export interface Schedule {
  date: string;
  time: string;
}

/** A published item waits for its date and time; `now` is the agency's own, YYYY-MM-DDTHH:mm. */
export function standingOf(isPublished: boolean, { date, time }: Schedule, now: string): Standing {
  if (!isPublished) return "draft";
  return date && `${date}T${time || "00:00"}` > now ? "scheduled" : "live";
}

/** The schedule the API takes. A draft keeps the date as the planned one. */
export const scheduleBody = ({ date, time }: Schedule, intent: SaveIntent) => ({
  date: date || null,
  time: date && time ? time : null,
  publishNow: intent === "publish" && !date,
  keepDraft: intent === "draft",
});
export type ScheduleBody = ReturnType<typeof scheduleBody>;

interface Release {
  /** Where it stands before the save, and the schedule it was saved with. */
  before: { standing: Standing; schedule: Schedule };
  after: Standing;
  schedule: Schedule;
}

/**
 * The schedule to save first when files go with something the client can't see
 * yet: it stays hidden until they are in. None when it stays hidden anyway, or
 * is already out.
 */
export function heldSchedule({ before, after, schedule }: Release): ScheduleBody | null {
  if (after === "draft" || before.standing === "live") return null;
  if (before.standing === "draft") return scheduleBody(schedule, "draft");
  return after === "live" ? scheduleBody(before.schedule, "publish") : null;
}

/** What the publishing button does. */
export type ReleaseLabel = "saveChanges" | "schedule" | "publish";

export function releaseLabel(before: Standing, after: Standing): ReleaseLabel {
  if (before === after) return "saveChanges";
  return after === "scheduled" ? "schedule" : "publish";
}
