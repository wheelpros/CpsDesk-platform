import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { clientAccounts, users } from "../core/people";
import { BOOKING_REQUEST_STATUSES } from "./meetings";

/**
 * A staff member asks someone on a client's team or a guest to pick one of their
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
    // Who on the client's team was asked; null means the account's owner.
    attendeeUserId: uuid("attendee_user_id"),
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
    check(
      "booking_requests_attendee_user_check",
      sql`${t.attendeeUserId} is null or ${t.clientAccountId} is not null`,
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
