import { sql } from "drizzle-orm";
import {
  boolean,
  check,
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
import { createdAt, tenantPolicy } from "./tenancy";
import { agencies } from "./agencies";
import { clientAccounts, users } from "./people";

export const CHAT_KINDS = ["staff", "client"] as const;
/** Portal items a message can point at. */
export const MESSAGE_LINK_TYPES = ["project", "phase", "post", "form"] as const;
export const MESSAGE_MAX_LENGTH = 2000;

/**
 * A private chat between two people, with two sides:
 *   staff   two staff members; side A is the lower user id, side B the higher.
 *   client  a staff member (the Director or the client's account manager) on
 *           side A and a client company on side B. The company's owner speaks
 *           for it, so a new owner takes over its history.
 * Each side's delivered and read marks are message numbers (seq), kept here so
 * they move with the side rather than with one person.
 */
export const chats = pgTable(
  "chats",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    kind: text("kind", { enum: CHAT_KINDS }).notNull(),
    staffUserId: uuid("staff_user_id").notNull(),
    peerUserId: uuid("peer_user_id"),
    clientAccountId: uuid("client_account_id"),
    lastSeq: integer("last_seq").notNull().default(0),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
    aDeliveredSeq: integer("a_delivered_seq").notNull().default(0),
    aReadSeq: integer("a_read_seq").notNull().default(0),
    bDeliveredSeq: integer("b_delivered_seq").notNull().default(0),
    bReadSeq: integer("b_read_seq").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    index("chats_agency_id_idx").on(t.agencyId),
    index("chats_staff_idx").on(t.agencyId, t.staffUserId),
    index("chats_peer_idx").on(t.agencyId, t.peerUserId),
    unique("chats_agency_id_id_key").on(t.agencyId, t.id),
    uniqueIndex("chats_staff_pair_key")
      .on(t.agencyId, t.staffUserId, t.peerUserId)
      .where(sql`${t.kind} = 'staff'`),
    uniqueIndex("chats_client_key")
      .on(t.agencyId, t.clientAccountId, t.staffUserId)
      .where(sql`${t.kind} = 'client'`),
    check("chats_kind_check", sql`${t.kind} in ('staff', 'client')`),
    check(
      "chats_sides_check",
      sql`(${t.kind} = 'staff' and ${t.peerUserId} is not null and ${t.clientAccountId} is null and ${t.staffUserId} < ${t.peerUserId})
       or (${t.kind} = 'client' and ${t.peerUserId} is null and ${t.clientAccountId} is not null)`,
    ),
    check(
      "chats_marks_check",
      sql`least(${t.aDeliveredSeq}, ${t.aReadSeq}, ${t.bDeliveredSeq}, ${t.bReadSeq}) >= 0
       and greatest(${t.aDeliveredSeq}, ${t.aReadSeq}, ${t.bDeliveredSeq}, ${t.bReadSeq}) <= ${t.lastSeq}`,
    ),
    foreignKey({
      name: "chats_staff_fk",
      columns: [t.agencyId, t.staffUserId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "chats_peer_fk",
      columns: [t.agencyId, t.peerUserId],
      foreignColumns: [users.agencyId, users.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "chats_client_fk",
      columns: [t.agencyId, t.clientAccountId],
      foreignColumns: [clientAccounts.agencyId, clientAccounts.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

/**
 * One message, numbered within its chat. Deleting one blanks it and keeps the
 * row, so replies to it still read "deleted". client_ref is the sender's own
 * id for the send, so a retried send lands once. The reply's foreign key
 * (SET NULL of that column alone) is in the messages_rls migration.
 */
export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agencyId: uuid("agency_id")
      .notNull()
      .references(() => agencies.id, { onDelete: "restrict" }),
    chatId: uuid("chat_id").notNull(),
    seq: integer("seq").notNull(),
    // No foreign key: a message outlives its sender's account; the name stays with it.
    senderUserId: uuid("sender_user_id").notNull(),
    senderName: text("sender_name").notNull(),
    body: text("body").notNull(),
    replyToId: uuid("reply_to_id"),
    linkType: text("link_type", { enum: MESSAGE_LINK_TYPES }),
    linkId: uuid("link_id"),
    clientRef: uuid("client_ref"),
    createdAt: createdAt(),
    editedAt: timestamp("edited_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("chat_messages_agency_id_idx").on(t.agencyId),
    unique("chat_messages_agency_id_id_key").on(t.agencyId, t.id),
    unique("chat_messages_seq_key").on(t.agencyId, t.chatId, t.seq),
    uniqueIndex("chat_messages_client_ref_key")
      .on(t.agencyId, t.chatId, t.senderUserId, t.clientRef)
      .where(sql`${t.clientRef} is not null`),
    check("chat_messages_seq_check", sql`${t.seq} > 0`),
    check(
      "chat_messages_body_length",
      sql`char_length(${t.body}) <= ${sql.raw(String(MESSAGE_MAX_LENGTH))}
       and (${t.deletedAt} is not null or char_length(btrim(${t.body})) > 0)`,
    ),
    check("chat_messages_sender_name_length", sql`char_length(${t.senderName}) between 1 and 150`),
    check(
      "chat_messages_link_check",
      sql`(${t.linkType} is null) = (${t.linkId} is null)
       and (${t.linkType} is null or ${t.linkType} in ('project', 'phase', 'post', 'form'))`,
    ),
    foreignKey({
      name: "chat_messages_chat_fk",
      columns: [t.agencyId, t.chatId],
      foreignColumns: [chats.agencyId, chats.id],
    }).onDelete("cascade"),
    tenantPolicy(() => t.agencyId),
  ],
);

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
