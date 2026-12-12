import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy, updatedAt } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { users } from "../core/people";

export const REPORT_STATUSES = ["open", "sent", "returned", "reviewed"] as const;
export const REPORT_CHALLENGE_PRIORITIES = ["low", "medium", "high"] as const;

/**
 * One person's activity report: their own, or one someone else requested
 * (created_by is then not the author), which always has a due day. An open
 * report is still to fill in until started_at is set. Overdue is worked out
 * from due_date in the agency's time zone, never stored.
 */
export const activityReports = pgTable(
  "activity_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    // No foreign keys: a report outlives its author and whoever asked for it.
    authorUserId: uuid("author_user_id").notNull(),
    createdBy: uuid("created_by").notNull(),
    dueDate: date("due_date", { mode: "string" }),
    status: text("status", { enum: REPORT_STATUSES }).notNull().default("open"),
    outstanding: text("outstanding"),
    priorities: text("priorities"),
    challenges: text("challenges"),
    challengePriority: text("challenge_priority", { enum: REPORT_CHALLENGE_PRIORITIES }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    // The latest time it was sent; earlier ones are on their reviews.
    sentAt: timestamp("sent_at", { withTimezone: true }),
    idempotencyKey: text("idempotency_key"),
    version: integer("version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("activity_reports_agency_id_idx").on(t.agencyId),
    index("activity_reports_author_idx").on(t.agencyId, t.authorUserId),
    index("activity_reports_status_idx").on(t.agencyId, t.status),
    unique("activity_reports_agency_id_id_key").on(t.agencyId, t.id),
    // One request makes a report per person, all under its key.
    uniqueIndex("activity_reports_idempotency_key").on(
      t.agencyId,
      t.createdBy,
      t.idempotencyKey,
      t.authorUserId,
    ),
    check("activity_reports_title_length", sql`char_length(${t.title}) between 1 and 200`),
    check(
      "activity_reports_status_check",
      sql`${t.status} in ('open', 'sent', 'returned', 'reviewed')`,
    ),
    check("activity_reports_sent_check", sql`${t.status} = 'open' or ${t.sentAt} is not null`),
    check(
      "activity_reports_due_check",
      sql`(${t.createdBy} = ${t.authorUserId}) = (${t.dueDate} is null)`,
    ),
    check("activity_reports_outstanding_length", sql`char_length(${t.outstanding}) <= 5000`),
    check("activity_reports_priorities_length", sql`char_length(${t.priorities}) <= 5000`),
    check("activity_reports_challenges_length", sql`char_length(${t.challenges}) <= 5000`),
    check(
      "activity_reports_challenge_priority_check",
      sql`${t.challengePriority} in ('low', 'medium', 'high')`,
    ),
    tenantPolicy(() => t.agencyId),
  ],
);

/** Who may review a report; any one of them finishes it. */
export const reportReviewers = pgTable(
  "report_reviewers",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    reportId: uuid("report_id").notNull(),
    userId: uuid("user_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.reportId, t.userId] }),
    index("report_reviewers_user_idx").on(t.agencyId, t.userId),
    foreignKey({
      name: "report_reviewers_report_fk",
      columns: [t.agencyId, t.reportId],
      foreignColumns: [activityReports.agencyId, activityReports.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "report_reviewers_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
