import type { Meeting } from "@cpsdesk/contracts";
import type { CalendarEntry } from "@/features/projects/calendar/month-calendar";
import { clockOf, dayOf } from "./meeting-time";

/** Meetings still on: a declined or cancelled one leaves the calendar. */
export const isLive = (meeting: Meeting) =>
  meeting.status === "pending" || meeting.status === "confirmed";

/** A meeting on the calendar, on its day in this browser's zone. */
export function meetingEntry(meeting: Meeting): CalendarEntry {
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

export const onDay = (meetings: readonly Meeting[], day: string) =>
  meetings.filter((meeting) => dayOf(meeting.startsAt) === day);
