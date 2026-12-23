import type { MeetingAction, MeetingStatus, MeetingViewerState } from "@cpsdesk/contracts";
import type {
  ClientMeetingViewer,
  MeetingViewer,
  StaffMeetingViewer,
} from "../view/meeting-viewer";

/** The parts of a meeting the rules read. */
export interface MeetingFacts {
  status: MeetingStatus;
  requestedBy: "staff" | "client";
  requestedByUserId: string | null;
  hostUserId: string | null;
  /** The client's person it's with; null leaves it to the account's owner. */
  attendeeUserId: string | null;
  /** Null while a client's request waits for a time, so it never starts or expires. */
  startsAt: Date | null;
}

const isPending = (meeting: MeetingFacts) => meeting.status === "pending";
const hasStarted = ({ startsAt }: MeetingFacts, now: Date) => startsAt !== null && startsAt <= now;
const isHostOrRequester = (meeting: MeetingFacts, id: string) =>
  meeting.hostUserId === id || meeting.requestedByUserId === id;

/** Only the person the team chose speaks for the client; the owner when nobody was chosen. */
const speaksForClient = (viewer: ClientMeetingViewer, meeting: MeetingFacts) =>
  meeting.attendeeUserId ? meeting.attendeeUserId === viewer.id : viewer.isOwner;

/** Whether this viewer is the one a pending meeting is waiting on. */
export function canAnswer(viewer: MeetingViewer, meeting: MeetingFacts, now: Date): boolean {
  if (!isPending(meeting) || hasStarted(meeting, now)) return false;
  if (viewer.kind === "client") {
    return meeting.requestedBy === "staff" && speaksForClient(viewer, meeting);
  }
  return meeting.requestedBy === "client" && viewer.canUse;
}

/** Giving a client's request the time it came without. */
export const canSetTime = (viewer: StaffMeetingViewer, meeting: MeetingFacts): boolean =>
  meeting.startsAt === null &&
  isPending(meeting) &&
  meeting.requestedBy === "client" &&
  viewer.canUse;

/** Rewording or moving it: whoever asked, while it's pending; the host once it's confirmed. */
export function canEdit(viewer: MeetingViewer, meeting: MeetingFacts, now: Date): boolean {
  if (hasStarted(meeting, now)) return false;
  if (viewer.kind === "client") {
    return (
      isPending(meeting) &&
      meeting.requestedBy === "client" &&
      meeting.requestedByUserId === viewer.id
    );
  }
  if (!viewer.canUse) return false;
  if (isPending(meeting))
    return meeting.requestedBy === "staff" && isHostOrRequester(meeting, viewer.id);
  return meeting.status === "confirmed" && meeting.hostUserId === viewer.id;
}

/** A client taking back their own request before anyone answers. */
export function canWithdraw(viewer: MeetingViewer, meeting: MeetingFacts, now: Date): boolean {
  return (
    viewer.kind === "client" &&
    isPending(meeting) &&
    !hasStarted(meeting, now) &&
    meeting.requestedBy === "client" &&
    meeting.requestedByUserId === viewer.id
  );
}

/**
 * Calling off a meeting that hasn't happened: the staff who sent or host it,
 * and on the client side whoever it's with or asked for it.
 */
export function canCancel(viewer: MeetingViewer, meeting: MeetingFacts, now: Date): boolean {
  if (hasStarted(meeting, now)) return false;
  if (viewer.kind === "client") {
    return (
      meeting.status === "confirmed" &&
      (speaksForClient(viewer, meeting) || meeting.requestedByUserId === viewer.id)
    );
  }
  if (!viewer.canUse) return false;
  if (meeting.status === "confirmed") return true;
  return (
    isPending(meeting) && meeting.requestedBy === "staff" && isHostOrRequester(meeting, viewer.id)
  );
}

/** Where it stands for this viewer: settled, or waiting on them or on the other side. */
export function viewerStateOf(
  viewer: MeetingViewer,
  meeting: MeetingFacts,
  now: Date,
): MeetingViewerState {
  if (!isPending(meeting)) return meeting.status as Exclude<MeetingStatus, "pending">;
  return canAnswer(viewer, meeting, now) ? "needs_answer" : "waiting_on_them";
}

export function actionsOf(
  viewer: MeetingViewer,
  meeting: MeetingFacts,
  now: Date,
): MeetingAction[] {
  const actions: MeetingAction[] = [];
  if (canAnswer(viewer, meeting, now)) {
    actions.push(meeting.startsAt ? "confirm" : "set_time", "decline");
  }
  if (canEdit(viewer, meeting, now)) actions.push("edit");
  if (canWithdraw(viewer, meeting, now)) actions.push("withdraw");
  else if (canCancel(viewer, meeting, now)) actions.push("cancel");
  return actions;
}
