import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { agencies } from "../core/agencies";
import { users } from "../core/people";
import { createdAt, tenantPolicy } from "../core/tenancy";

/** Matches the categories in @cpsdesk/contracts (checked by a test). */
export const NOTIFICATION_CATEGORIES = [
  "forms",
  "calendar",
  "content",
  "projects",
  "files",
  "leads",
  "clients",
  "announcements",
  "reports",
] as const;

/**
 * One notice for one person. It keeps what happened (type, target, a few
 * values such as a title) rather than finished sentences, so each reader gets
 * it in their own language and the link follows the target. Repeated events
 * on one target share a group key: while unread they stay one row, counted.
 */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    type: text("type").notNull(),
    category: text("category", { enum: NOTIFICATION_CATEGORIES }).notNull(),
    targetType: text("target_type").notNull(),
    targetId: uuid("target_id").notNull(),
    params: jsonb("params").$type<Record<string, string | number>>().notNull().default({}),
    groupKey: text("group_key"),
    groupCount: integer("group_count").notNull().default(1),
    readAt: timestamp("read_at", { withTimezone: true }),
    targetGoneAt: timestamp("target_gone_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("notifications_agency_id_idx").on(t.agencyId),
    index("notifications_inbox_idx").on(t.agencyId, t.userId, t.createdAt.desc()),
    index("notifications_unread_idx")
      .on(t.agencyId, t.userId)
      .where(sql`${t.readAt} is null`),
    index("notifications_target_idx").on(t.agencyId, t.targetType, t.targetId),
    uniqueIndex("notifications_open_group_key")
      .on(t.agencyId, t.userId, t.groupKey)
      .where(sql`${t.readAt} is null and ${t.groupKey} is not null`),
    unique("notifications_agency_id_id_key").on(t.agencyId, t.id),
    check("notifications_type_length", sql`char_length(${t.type}) between 3 and 60`),
    check("notifications_target_type_length", sql`char_length(${t.targetType}) between 1 and 40`),
    check("notifications_group_key_length", sql`char_length(${t.groupKey}) <= 200`),
    check("notifications_group_count_positive", sql`${t.groupCount} >= 1`),
    check(
      "notifications_category_check",
      sql`${t.category} in ('forms', 'calendar', 'content', 'projects', 'files', 'leads', 'clients', 'announcements', 'reports')`,
    ),
    foreignKey({
      name: "notifications_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
