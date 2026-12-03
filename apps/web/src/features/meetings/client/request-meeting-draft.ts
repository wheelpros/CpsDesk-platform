import type { Meeting } from "@cpsdesk/contracts";
import { today } from "@/shared/calendar/calendar-grid";
import { addDays, dayOf } from "../meeting-time";
import type { Duration } from "../pickers/duration-select";

export interface RequestDraft {
  topic: string;
  notes: string;
  duration: Duration;
  day: string;
  startsAt: string | null;
}

export const blankRequest = (): RequestDraft => ({
  topic: "",
  notes: "",
  duration: 30,
  day: addDays(today(), 1),
  startsAt: null,
});
export const requestFromMeeting = (meeting: Meeting): RequestDraft => ({
  topic: meeting.topic,
  notes: meeting.notes ?? "",
  duration: meeting.durationMinutes as Duration,
  day: dayOf(meeting.startsAt),
  startsAt: meeting.startsAt,
});
