import type { Meeting } from "./replies";

export interface CalledOff {
  how: "cancelled" | "declined";
  by: string | null;
  at: string | null;
  reason: string | null;
}

/** Who called a meeting off, when and why; null while it is still on. */
export function calledOffOf(meeting: Meeting): CalledOff | null {
  if (meeting.status === "cancelled") {
    return {
      how: "cancelled",
      by: meeting.cancelledBy?.name ?? null,
      at: meeting.cancelledAt,
      reason: meeting.cancelReason,
    };
  }
  if (meeting.status === "declined") {
    return {
      how: "declined",
      by: meeting.answeredBy?.name ?? null,
      at: meeting.answeredAt,
      reason: meeting.attendeeMessage,
    };
  }
  return null;
}
