import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy, updatedAt } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { clientAccounts } from "../core/people";

export const MEETING_STATUSES = ["pending", "confirmed", "declined", "cancelled"] as const;
export const MEETING_REQUESTERS = ["staff", "client"] as const;
/** How a meeting came about: added by staff, sent to a client, asked for by one, or picked from a booking link. */
export const MEETING_SOURCES = ["direct", "proposal", "request", "booking"] as const;
export const BOOKING_REQUEST_STATUSES = ["open", "picked", "closed", "cancelled"] as const;

/** Bookable hours, per weekday, as [from, to] pairs in the staff member's own zone ("09:00"). */
export type WeeklyHours = Record<
  "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun",
  [string, string][]
>;

/**
 * One meeting between the agency and a client account or a guest. A pending
 * one waits on whoever didn't ask: requested_by says which side that is. The
 * host's, the booking request's and the client member's foreign keys (SET NULL
 * of that column alone) are in the meetings_rls and client_attendee migrations.
 */
export const meetings = pgTable(
  "meetings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id"),
    // Who on the client's team it's with; null leaves it to the account's owner.
    attendeeUserId: uuid("attendee_user_id"),
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    // Null while a client's request waits for someone to answer it.
    hostUserId: uuid("host_user_id"),
    requestedBy: text("requested_by", { enum: MEETING_REQUESTERS }).notNull(),
    source: text("source", { enum: MEETING_SOURCES }).notNull(),
    // No foreign keys: who asked, answered and cancelled outlive their accounts.
    requestedByUserId: uuid("requested_by_user_id"),
    answeredByUserId: uuid("answered_by_user_id"),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    topic: text("topic").notNull(),
    notes: text("notes"),
    attendeeMessage: text("attendee_message"),
    // A client asks without a time, so these three are null until staff set one.
    startsAt: timestamp("starts_at", { withTimezone: true }),
    durationMinutes: integer("duration_minutes"),
    // The zone the time was chosen in, for invites and for showing it as the host sees it.
    timeZone: text("time_zone"),
    status: text("status", { enum: MEETING_STATUSES }).notNull().default("pending"),
    cancelReason: text("cancel_reason"),
    cancelledByUserId: uuid("cancelled_by_user_id"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    bookingRequestId: uuid("booking_request_id"),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t): PgTableExtraConfigValue[] => [
    index("meetings_agency_id_idx").on(t.agencyId),
    index("meetings_client_idx").on(t.agencyId, t.clientAccountId, t.startsAt),
    index("meetings_host_idx").on(t.agencyId, t.hostUserId, t.startsAt),
    unique("meetings_agency_id_id_key").on(t.agencyId, t.id),
    check(
      "meetings_attendee_check",
      sql`(${t.clientAccountId} is null) <> (${t.guestEmail} is null)`,
    ),
    check(
      "meetings_attendee_user_check",
      sql`${t.attendeeUserId} is null or ${t.clientAccountId} is not null`,
    ),
    check(
      "meetings_guest_check",
      sql`${t.guestEmail} is null or (${t.guestName} is not null and char_length(${t.guestName}) between 1 and 150 and char_length(${t.guestEmail}) between 3 and 190)`,
    ),
    check("meetings_topic_length", sql`char_length(${t.topic}) between 1 and 200`),
    check("meetings_notes_length", sql`char_length(${t.notes}) <= 2000`),
    check("meetings_message_length", sql`char_length(${t.attendeeMessage}) <= 1000`),
    check("meetings_cancel_reason_length", sql`char_length(${t.cancelReason}) <= 500`),
    check("meetings_duration_check", sql`${t.durationMinutes} between 5 and 480`),
    check("meetings_time_zone_length", sql`char_length(${t.timeZone}) between 1 and 64`),
    check(
      "meetings_time_check",
      sql`num_nulls(${t.startsAt}, ${t.durationMinutes}, ${t.timeZone}) = 0
        or (num_nulls(${t.startsAt}, ${t.durationMinutes}, ${t.timeZone}) = 3
          and ${t.requestedBy} = 'client' and ${t.status} <> 'confirmed')`,
    ),
    check(
      "meetings_status_check",
      sql`${t.status} in ('pending', 'confirmed', 'declined', 'cancelled')`,
    ),
    check("meetings_requested_by_check", sql`${t.requestedBy} in ('staff', 'client')`),
    check(
      "meetings_source_check",
      sql`${t.source} in ('direct', 'proposal', 'request', 'booking')`,
    ),
    foreignKey({
      name: "meetings_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
