import type { Meeting } from "@cpsdesk/contracts";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { today } from "@/shared/calendar/calendar-grid";
import { addDays, dayOf } from "../meeting-time";
import { openTimesQuery } from "../meetings-queries";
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

/** Starts a new request on the first day the team has open times, within the next two weeks. */
export function useFirstOpenDay(
  enabled: boolean,
  duration: number,
  zone: string,
  onFound: (day: string) => void,
) {
  const from = addDays(today(), 1);
  const ahead = useQuery({
    ...openTimesQuery("client", from, addDays(from, 13), duration, zone),
    enabled,
  });
  const first = ahead.data?.slots[0]?.startsAt;
  const found = first ? dayOf(first) : null;
  useEffect(() => {
    if (enabled && found) onFound(found);
    // Only when a first day turns up; the reader's own choice wins after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, found]);
}
