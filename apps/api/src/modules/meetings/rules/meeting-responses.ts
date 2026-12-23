import type { AnswerMeeting, CancelMeeting } from "@cpsdesk/contracts";
import type { MeetingWrite } from "../meeting-record";
import type { MeetingViewer } from "../view/meeting-viewer";
import { canAnswer, canCancel, canWithdraw, type MeetingFacts } from "./meeting-rules";

type AnswerableMeeting = MeetingFacts & { id: string; durationMinutes: number | null };

/**
 * Only staff confirmations can assign a host or require a new time check. A
 * request without a time can be declined, but not confirmed as it is.
 */
export function planAnswer(
  viewer: MeetingViewer,
  meeting: AnswerableMeeting,
  input: Pick<AnswerMeeting, "answer" | "message" | "force">,
  now: Date,
) {
  if (!canAnswer(viewer, meeting, now)) return null;
  const { startsAt, durationMinutes } = meeting;
  const hasTime = startsAt !== null && durationMinutes !== null;
  if (input.answer === "confirm" && !hasTime) return null;

  const event = input.answer === "confirm" ? "confirmed" : "declined";
  const write: Omit<MeetingWrite, "actor"> = {
    action: `meeting.${event}`,
    change: {
      status: event,
      answeredByUserId: viewer.id,
      answeredAt: now,
      attendeeMessage: input.message,
    },
  };
  if (viewer.kind === "staff") {
    const hostUserId = meeting.hostUserId ?? viewer.id;
    write.change.hostUserId = event === "confirmed" ? hostUserId : meeting.hostUserId;
    write.needs =
      event === "confirmed" && hasTime && !input.force
        ? { hostUserId, startsAt, durationMinutes, exceptId: meeting.id }
        : null;
  }
  return { event, write } as const;
}

/** Both actions close a meeting, with distinct eligibility, audit and notification events. */
export function planCancellation(
  viewer: MeetingViewer,
  meeting: MeetingFacts,
  how: "withdraw" | "cancel",
  reason: CancelMeeting["reason"],
  now: Date,
) {
  const allowed = how === "withdraw" ? canWithdraw : canCancel;
  if (!allowed(viewer, meeting, now)) return null;

  const event = how === "withdraw" ? "withdrawn" : "cancelled";
  return {
    event,
    write: {
      action: `meeting.${event}`,
      change: {
        status: "cancelled",
        cancelReason: reason,
        cancelledByUserId: viewer.id,
        cancelledAt: now,
      },
    },
  } as const;
}
