import type { Meeting } from "@cpsdesk/contracts";
import { actionsOf, viewerStateOf } from "../rules/meeting-rules";
import type { MeetingViewer } from "./meeting-viewer";
import type { MeetingRecord } from "../meeting-record";

const iso = (at: Date) => at.toISOString();
const person = (id: string | null, name: string | null) => (id && name ? { id, name } : null);

function endOf({ startsAt, durationMinutes }: MeetingRecord): string | null {
  if (!startsAt || !durationMinutes) return null;
  return iso(new Date(startsAt.getTime() + durationMinutes * 60_000));
}

/** A meeting as this viewer reads it: their state, their actions, nothing of another side's. */
export function toMeeting(row: MeetingRecord, viewer: MeetingViewer, now: Date): Meeting {
  return {
    id: row.id,
    topic: row.topic,
    notes: row.notes,
    startsAt: row.startsAt && iso(row.startsAt),
    endsAt: endOf(row),
    durationMinutes: row.durationMinutes,
    timeZone: row.timeZone,
    status: row.status,
    source: row.source,
    requestedBy: row.requestedBy,
    requester: person(row.requestedByUserId, row.requesterName),
    attendee:
      row.clientAccountId !== null
        ? {
            kind: "client",
            id: row.clientAccountId,
            name: row.clientName ?? "",
            member: person(row.attendeeUserId, row.attendeeName),
          }
        : { kind: "guest", name: row.guestName ?? "", email: row.guestEmail ?? "" },
    host: person(row.hostUserId, row.hostName),
    answeredBy: person(row.answeredByUserId, row.answeredByName),
    answeredAt: row.answeredAt ? iso(row.answeredAt) : null,
    attendeeMessage: row.attendeeMessage,
    cancelReason: row.cancelReason,
    cancelledBy: person(row.cancelledByUserId, row.cancelledByName),
    cancelledAt: row.cancelledAt ? iso(row.cancelledAt) : null,
    version: row.version,
    viewerState: viewerStateOf(viewer, row, now),
    actions: actionsOf(viewer, row, now),
  };
}

/** The tab counts, over everything still to come. */
export function countsOf(items: Meeting[]) {
  return {
    needsAnswer: items.filter((m) => m.viewerState === "needs_answer").length,
    waitingOnThem: items.filter((m) => m.viewerState === "waiting_on_them").length,
    upcoming: items.filter((m) => m.viewerState === "confirmed").length,
  };
}
