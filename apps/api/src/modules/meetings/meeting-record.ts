import type { AuditAction } from "@cpsdesk/contracts";
import type { Actor, meetings } from "@cpsdesk/db";
import type { Clash, HostTime } from "./host-time.repository";

export type MeetingRow = typeof meetings.$inferSelect;
export type NewMeeting = typeof meetings.$inferInsert;

export interface MeetingWrite {
  change: MeetingChange;
  action: AuditAction;
  actor: Actor;
  needs?: HostTime | null;
}

/** A meeting with the names the pages show. */
export interface MeetingRecord extends MeetingRow {
  clientName: string | null;
  requesterName: string | null;
  attendeeName: string | null;
  hostName: string | null;
  answeredByName: string | null;
  cancelledByName: string | null;
}

/** What a write changes. The version moves on with every one. */
export type MeetingChange = Partial<
  Pick<
    MeetingRow,
    | "topic"
    | "notes"
    | "startsAt"
    | "durationMinutes"
    | "timeZone"
    | "status"
    | "requestedBy"
    | "hostUserId"
    | "attendeeUserId"
    | "answeredByUserId"
    | "answeredAt"
    | "attendeeMessage"
    | "cancelReason"
    | "cancelledByUserId"
    | "cancelledAt"
  >
>;

export type InsertOutcome = { kind: "inserted"; id: string } | { kind: "clash"; clashes: Clash[] };
export type ChangeOutcome =
  { kind: "changed" } | { kind: "stale" } | { kind: "clash"; clashes: Clash[] };
