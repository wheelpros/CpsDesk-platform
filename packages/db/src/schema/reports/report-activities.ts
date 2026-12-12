import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { activityReports } from "./reports";

export const REPORT_WORK_STATUSES = ["todo", "in_progress", "follow_up", "done"] as const;

/** One thing to do on a report, how far it is and what came of it. */
export const reportActivities = pgTable(
  "report_activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    reportId: uuid("report_id").notNull(),
    position: integer("position").notNull(),
    title: text("title").notNull(),
    details: text("details"),
    status: text("status", { enum: REPORT_WORK_STATUSES }).notNull().default("todo"),
    outcome: text("outcome"),
    // Added by the author to a report someone requested: the requester's plan leaves it alone.
    addedByAuthor: boolean("added_by_author").notNull().default(false),
  },
  (t) => [
    index("report_activities_agency_id_idx").on(t.agencyId),
    index("report_activities_report_idx").on(t.agencyId, t.reportId, t.position),
    unique("report_activities_agency_id_id_key").on(t.agencyId, t.id),
    check("report_activities_title_length", sql`char_length(${t.title}) between 1 and 200`),
    check("report_activities_details_length", sql`char_length(${t.details}) <= 2000`),
    check("report_activities_outcome_length", sql`char_length(${t.outcome}) <= 5000`),
    check(
      "report_activities_status_check",
      sql`${t.status} in ('todo', 'in_progress', 'follow_up', 'done')`,
    ),
    foreignKey({
      name: "report_activities_report_fk",
      columns: [t.agencyId, t.reportId],
      foreignColumns: [activityReports.agencyId, activityReports.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
