import { sql } from "drizzle-orm";
import { boolean, check, foreignKey, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { users } from "../core/people";
import { tenantPolicy } from "../core/tenancy";
import { NOTIFICATION_CATEGORIES } from "./notifications";

/**
 * How a person hears about one category beyond the portal itself, where
 * notices always appear. No row means the category's defaults.
 */
export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    category: text("category", { enum: NOTIFICATION_CATEGORIES }).notNull(),
    email: boolean("email").notNull(),
    push: boolean("push").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.userId, t.category] }),
    check(
      "notification_preferences_category_check",
      sql`${t.category} in ('forms', 'calendar', 'content', 'projects', 'files', 'leads', 'clients', 'announcements', 'reports')`,
    ),
    foreignKey({
      name: "notification_preferences_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/** A person's settings that cover every category. No row means the defaults. */
export const notificationSettings = pgTable(
  "notification_settings",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    sound: boolean("sound").notNull().default(true),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.userId] }),
    foreignKey({
      name: "notification_settings_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
