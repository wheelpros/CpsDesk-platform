import {
  boolean,
  foreignKey,
  index,
  pgTable,
  primaryKey,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { chats } from "./messages";
import { users } from "../core/people";

/** Someone who has muted a chat until a time; no row means notifications are on. */
export const chatMutes = pgTable(
  "chat_mutes",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    chatId: uuid("chat_id").notNull(),
    userId: uuid("user_id").notNull(),
    mutedUntil: timestamp("muted_until", { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.chatId, t.userId] }),
    index("chat_mutes_user_idx").on(t.agencyId, t.userId),
    foreignKey({
      name: "chat_mutes_chat_fk",
      columns: [t.agencyId, t.chatId],
      foreignColumns: [chats.agencyId, chats.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "chat_mutes_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * Each person's messaging state: when they were last seen, and whether and
 * when they were last emailed about unread messages.
 */
export const messageSettings = pgTable(
  "message_settings",
  {
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull(),
    emailUnread: boolean("email_unread").notNull().default(true),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    lastEmailedAt: timestamp("last_emailed_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.agencyId, t.userId] }),
    foreignKey({
      name: "message_settings_user_fk",
      columns: [t.agencyId, t.userId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);
