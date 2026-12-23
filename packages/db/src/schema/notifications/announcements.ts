import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { createdAt, tenantPolicy } from "../core/tenancy";

export const ANNOUNCEMENT_AUDIENCES = ["team", "clients"] as const;

/**
 * A notice written by hand, to the team or to clients. Who received it lives
 * in their notifications, which point here. The sender is kept by name too,
 * so the notice still says who sent it after their account is gone.
 */
export const announcements = pgTable(
  "announcements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    audience: text("audience", { enum: ANNOUNCEMENT_AUDIENCES }).notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    eventDate: date("event_date"),
    imageKey: text("image_key"),
    emailed: boolean("emailed").notNull().default(false),
    /** How many people it reached. Their notices are cleared in time, so it is kept here. */
    recipientCount: integer("recipient_count").notNull().default(0),
    editedAt: timestamp("edited_at", { withTimezone: true }),
    sentByUserId: uuid("sent_by_user_id"),
    sentByName: text("sent_by_name").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("announcements_agency_id_idx").on(t.agencyId, t.createdAt),
    unique("announcements_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("announcements_image_key").on(t.imageKey),
    check("announcements_audience_check", sql`${t.audience} in ('team', 'clients')`),
    check("announcements_title_length", sql`char_length(${t.title}) between 1 and 150`),
    check("announcements_body_length", sql`char_length(${t.body}) between 1 and 2000`),
    tenantPolicy(() => t.agencyId),
  ],
);
