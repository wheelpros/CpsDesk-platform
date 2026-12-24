import type { Meeting } from "./replies";

type Timed = "startsAt" | "endsAt" | "durationMinutes" | "timeZone";

/** A meeting with a time, as every one on a calendar has. */
export type TimedMeeting = Omit<Meeting, Timed> & {
  [Field in Timed]: NonNullable<Meeting[Field]>;
};

/** False only for a client's request nobody has set a time for. */
export const hasTime = (meeting: Meeting): meeting is TimedMeeting => meeting.startsAt !== null;
