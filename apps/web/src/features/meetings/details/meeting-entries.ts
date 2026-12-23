import { hasTime, type Meeting, type TimedMeeting } from "@cpsdesk/contracts";
import type { CalendarEntry } from "@/shared/calendar/calendar-entry";
import { clockOf, dayOf } from "../meeting-time";

/** What a calendar shows: a declined or cancelled meeting leaves it, and a request without a time isn't on it yet. */
export const isLive = (meeting: Meeting): meeting is TimedMeeting =>
  hasTime(meeting) && (meeting.status === "pending" || meeting.status === "confirmed");

/** A meeting on the calendar, on its day in this browser's zone. */
export function meetingEntry(meeting: TimedMeeting): CalendarEntry {
  return {
    id: meeting.id,
    title: meeting.topic,
    date: dayOf(meeting.startsAt),
    time: clockOf(meeting.startsAt),
    minutes: meeting.durationMinutes,
    done: meeting.status === "confirmed",
    pending: meeting.status === "pending",
    kind: "meeting",
  };
}

export const onDay = (meetings: readonly TimedMeeting[], day: string) =>
  meetings.filter((meeting) => dayOf(meeting.startsAt) === day);
