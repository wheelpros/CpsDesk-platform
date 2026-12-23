import type { SetMeetingTime } from "@cpsdesk/contracts";
import type { MeetingWrite } from "../meeting-record";
import type { StaffMeetingViewer } from "../view/meeting-viewer";
import { canSetTime, type MeetingFacts } from "./meeting-rules";

type Timing = Pick<
  SetMeetingTime,
  "mode" | "topic" | "notes" | "durationMinutes" | "timeZone" | "force"
> & {
  startsAt: Date;
  attendeeUserId: string | null;
};

/**
 * Staff take a client's request and give it a time. Booking it settles it;
 * asking makes it a proposal the client's person answers like any other.
 */
export function planTiming(
  viewer: StaffMeetingViewer,
  meeting: MeetingFacts & { id: string },
  { mode, force, ...details }: Timing,
  now: Date,
) {
  if (!canSetTime(viewer, meeting)) return null;

  const { startsAt, durationMinutes } = details;
  const booking = mode === "direct";
  const write: Omit<MeetingWrite, "actor"> = {
    action: booking ? "meeting.scheduled" : "meeting.proposed",
    change: {
      ...details,
      hostUserId: viewer.id,
      ...(booking
        ? { status: "confirmed", answeredByUserId: viewer.id, answeredAt: now }
        : { requestedBy: "staff" }),
    },
    needs: force
      ? null
      : { hostUserId: viewer.id, startsAt, durationMinutes, exceptId: meeting.id },
  };
  return { event: booking ? "booked" : "proposed", write } as const;
}
