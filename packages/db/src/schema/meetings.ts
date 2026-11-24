import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { clientAccounts } from "./clients";
import { users } from "./people";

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

const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/**
 * One meeting between the agency and a client account or a guest. A pending
 * one waits on whoever didn't ask: requested_by says which side that is. The
 * host's and the booking request's foreign keys (SET NULL of that column
 * alone) are in the meetings_rls migration.
 */
export const meetings = pgTable(
  "meetings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    clientAccountId: uuid("client_account_id"),
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    // Null while a client's request waits for someone to answer it.
    hostUserId: uuid("host_user_id"),
    requestedBy: text("requested_by", { enum: MEETING_REQUESTERS }).notNull(),
    source: text("source", { enum: MEETING_SOURCES }).notNull(),
    // No foreign keys: who asked and who answered outlive their accounts.
    requestedByUserId: uuid("requested_by_user_id"),
    answeredByUserId: uuid("answered_by_user_id"),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    topic: text("topic").notNull(),
    notes: text("notes"),
    attendeeMessage: text("attendee_message"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    // The zone the time was chosen in, for invites and for showing it as the host sees it.
    timeZone: text("time_zone").notNull(),
    status: text("status", { enum: MEETING_STATUSES }).notNull().default("pending"),
    cancelReason: text("cancel_reason"),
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

/** When one staff member can be booked. One row each, made the first time they save it. */
export const staffAvailability = pgTable(
  "staff_availability",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    timeZone: text("time_zone").notNull(),
    slotMinutes: integer("slot_minutes").notNull().default(30),
    bufferMinutes: integer("buffer_minutes").notNull().default(0),
    noticeHours: integer("notice_hours").notNull().default(24),
    horizonDays: integer("horizon_days").notNull().default(30),
    weekly: jsonb("weekly").$type<WeeklyHours>().notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.userId] }),
    check("staff_availability_slot_check", sql`${t.slotMinutes} in (15, 30, 45, 60)`),
    check("staff_availability_buffer_check", sql`${t.bufferMinutes} between 0 and 60`),
    check("staff_availability_notice_check", sql`${t.noticeHours} between 0 and 168`),
    check("staff_availability_horizon_check", sql`${t.horizonDays} between 1 and 90`),
    check("staff_availability_time_zone_length", sql`char_length(${t.timeZone}) between 1 and 64`),
    foreignKey({
      name: "staff_availability_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** Days a staff member can't be booked, both ends included. */
export const staffTimeOff = pgTable(
  "staff_time_off",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    dateFrom: date("date_from", { mode: "string" }).notNull(),
    dateTo: date("date_to", { mode: "string" }).notNull(),
    label: text("label"),
  },
  (t): PgTableExtraConfigValue[] => [
    index("staff_time_off_agency_id_idx").on(t.agencyId),
    index("staff_time_off_user_idx").on(t.agencyId, t.userId, t.dateFrom),
    unique("staff_time_off_agency_id_id_key").on(t.agencyId, t.id),
    check("staff_time_off_dates_check", sql`${t.dateTo} >= ${t.dateFrom}`),
    check("staff_time_off_label_length", sql`char_length(${t.label}) <= 120`),
    foreignKey({
      name: "staff_time_off_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * A staff member asks a client account's owner or a guest to pick one of their
 * open times. Expiry isn't a status: a request is expired once window_to has passed.
 */
export const bookingRequests = pgTable(
  "booking_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    hostUserId: uuid("host_user_id").notNull(),
    clientAccountId: uuid("client_account_id"),
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    topic: text("topic").notNull(),
    notes: text("notes"),
    durationMinutes: integer("duration_minutes").notNull(),
    windowFrom: date("window_from", { mode: "string" }).notNull(),
    windowTo: date("window_to", { mode: "string" }).notNull(),
    status: text("status", { enum: BOOKING_REQUEST_STATUSES }).notNull().default("open"),
    meetingId: uuid("meeting_id"),
    createdAt: createdAt(),
  },
  (t): PgTableExtraConfigValue[] => [
    index("booking_requests_agency_id_idx").on(t.agencyId),
    index("booking_requests_host_idx").on(t.agencyId, t.hostUserId, t.status),
    index("booking_requests_client_idx").on(t.agencyId, t.clientAccountId, t.status),
    unique("booking_requests_agency_id_id_key").on(t.agencyId, t.id),
    check(
      "booking_requests_attendee_check",
      sql`(${t.clientAccountId} is null) <> (${t.guestEmail} is null)`,
    ),
    check("booking_requests_topic_length", sql`char_length(${t.topic}) between 1 and 200`),
    check("booking_requests_notes_length", sql`char_length(${t.notes}) <= 2000`),
    check("booking_requests_duration_check", sql`${t.durationMinutes} between 5 and 480`),
    check("booking_requests_window_check", sql`${t.windowTo} >= ${t.windowFrom}`),
    check(
      "booking_requests_status_check",
      sql`${t.status} in ('open', 'picked', 'closed', 'cancelled')`,
    ),
    foreignKey({
      name: "booking_requests_host_fk",
      columns: [t.agencyId, t.hostUserId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "booking_requests_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** The emailed link behind a booking request. Only the token's SHA-256 is kept. */
export const bookingRequestLinks = pgTable(
  "booking_request_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    bookingRequestId: uuid("booking_request_id").notNull(),
    userId: uuid("user_id"),
    email: text("email").notNull(),
    tokenHash: text("token_hash").notNull(),
    openedAt: timestamp("opened_at", { withTimezone: true }),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t): PgTableExtraConfigValue[] => [
    index("booking_request_links_agency_id_idx").on(t.agencyId),
    index("booking_request_links_request_idx").on(t.agencyId, t.bookingRequestId),
    unique("booking_request_links_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("booking_request_links_token_key").on(t.agencyId, t.tokenHash),
    foreignKey({
      name: "booking_request_links_request_fk",
      columns: [t.agencyId, t.bookingRequestId],
      foreignColumns: [bookingRequests.agencyId, bookingRequests.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "booking_request_links_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
