import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { reportActivities } from "./report-activities";
import { activityReports } from "./reports";

export const REPORT_VERDICTS = ["approved", "changes"] as const;

/**
 * Each review of a report: who, how it ended, and the sending it answered.
 * Reviews are kept as the report's history; a reopened one says who undid it.
 */
export const reportReviews = pgTable(
  "report_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    reportId: uuid("report_id").notNull(),
    reviewerUserId: uuid("reviewer_user_id").notNull(),
    result: text("result", { enum: REPORT_VERDICTS }).notNull(),
    note: text("note"),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull(),
    reopenedBy: uuid("reopened_by"),
    reopenedAt: timestamp("reopened_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("report_reviews_agency_id_idx").on(t.agencyId),
    index("report_reviews_report_idx").on(t.agencyId, t.reportId, t.createdAt),
    unique("report_reviews_agency_id_id_key").on(t.agencyId, t.id),
    check("report_reviews_result_check", sql`${t.result} in ('approved', 'changes')`),
    check("report_reviews_note_length", sql`char_length(${t.note}) <= 2000`),
    check(
      "report_reviews_reopened_check",
      sql`(${t.reopenedBy} is null) = (${t.reopenedAt} is null)`,
    ),
    foreignKey({
      name: "report_reviews_report_fk",
      columns: [t.agencyId, t.reportId],
      foreignColumns: [activityReports.agencyId, activityReports.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** What a review said about each activity. Changes always come with feedback. */
export const reportActivityReviews = pgTable(
  "report_activity_reviews",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    reviewId: uuid("review_id").notNull(),
    activityId: uuid("activity_id").notNull(),
    result: text("result", { enum: REPORT_VERDICTS }).notNull(),
    feedback: text("feedback"),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.reviewId, t.activityId] }),
    check("report_activity_reviews_result_check", sql`${t.result} in ('approved', 'changes')`),
    check(
      "report_activity_reviews_feedback_check",
      sql`char_length(${t.feedback}) <= 2000
        and (${t.result} = 'approved' or char_length(coalesce(${t.feedback}, '')) > 0)`,
    ),
    foreignKey({
      name: "report_activity_reviews_review_fk",
      columns: [t.agencyId, t.reviewId],
      foreignColumns: [reportReviews.agencyId, reportReviews.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "report_activity_reviews_activity_fk",
      columns: [t.agencyId, t.activityId],
      foreignColumns: [reportActivities.agencyId, reportActivities.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
