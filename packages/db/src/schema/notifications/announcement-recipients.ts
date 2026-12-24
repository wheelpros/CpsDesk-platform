import { foreignKey, index, pgTable, unique, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { users } from "../core/people";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { announcements } from "./announcements";

/**
 * Who an announcement was sent to, kept because their notices are cleared in
 * time. A client company is listed through the person who received it.
 */
export const announcementRecipients = pgTable(
  "announcement_recipients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    announcementId: uuid("announcement_id").notNull(),
    userId: uuid("user_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("announcement_recipients_user_idx").on(t.agencyId, t.userId),
    unique("announcement_recipients_agency_id_id_key").on(t.agencyId, t.id),
    unique("announcement_recipients_person_key").on(t.agencyId, t.announcementId, t.userId),
    foreignKey({
      name: "announcement_recipients_announcement_fk",
      columns: [t.agencyId, t.announcementId],
      foreignColumns: [announcements.agencyId, announcements.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "announcement_recipients_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
