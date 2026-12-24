import {
  hasTime,
  type Meeting,
  type MeetingAttendee,
  type MeetingViewerState,
} from "@cpsdesk/contracts";
import type { TFunction } from "i18next";
import { isolate } from "@/shared/lib/bidi";
import type { MeetingSide } from "../meetings-api";

/**
 * Where a meeting stands, in the reader's words: staff wait on "the client"
 * (or the guest), clients wait on the agency or on the colleague it asked, and
 * "waiting on you" means the reader is the one to answer.
 */
export function stateLabel(
  meeting: Meeting,
  side: MeetingSide,
  t: TFunction,
  agency: string,
): string {
  if (side === "client") {
    if (meeting.viewerState === "waiting_on_them" && !hasTime(meeting)) {
      return t("meetings.state.client.waiting_for_time");
    }
    const asked = meeting.requestedBy === "staff" ? memberOf(meeting.attendee) : null;
    if (meeting.viewerState === "waiting_on_them" && meeting.requestedBy === "staff" && !asked) {
      return t("meetings.state.client.waiting_on_owner");
    }
    return t(`meetings.state.client.${meeting.viewerState}`, {
      agency: isolate(asked?.name ?? agency),
    });
  }
  if (meeting.viewerState === "waiting_on_them" && meeting.attendee.kind === "guest") {
    return t("meetings.state.guest");
  }
  return t(`meetings.state.staff.${meeting.viewerState}`);
}

export type BadgeTone = "success" | "warn" | "danger" | "neutral";

export const stateTone: Record<MeetingViewerState, BadgeTone> = {
  needs_answer: "warn",
  waiting_on_them: "neutral",
  confirmed: "success",
  declined: "danger",
  cancelled: "danger",
};

/** Who on the client's team a meeting is with, when staff chose someone. */
export const memberOf = (attendee: MeetingAttendee) =>
  attendee.kind === "client" ? attendee.member : null;

/** The client or guest, and who at the client. */
export function attendeeLabel(attendee: MeetingAttendee): string {
  const member = memberOf(attendee);
  return member ? `${isolate(attendee.name)} · ${isolate(member.name)}` : attendee.name;
}

/** Who the meeting is with, from the reader's side: the client or guest for staff, the host for clients. */
export function counterpartOf(meeting: Meeting, side: MeetingSide): string | null {
  if (side === "client") return meeting.host?.name ?? null;
  return attendeeLabel(meeting.attendee);
}
