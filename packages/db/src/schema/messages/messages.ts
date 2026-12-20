import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { createdAt, tenantPolicy } from "../core/tenancy";
import { agencies } from "../core/agencies";
import { clientAccounts, users } from "../core/people";

export const CHAT_KINDS = ["staff", "client"] as const;
/** Portal items a message can point at. */
export const MESSAGE_LINK_TYPES = ["project", "phase", "post", "form"] as const;
export const MESSAGE_MAX_LENGTH = 2000;

/**
 * A private chat between two people, with two sides:
 *   staff   two staff members; side A is the lower user id, side B the higher.
 *   client  a staff member (the Director or the client's account manager) on
 *           side A and one member of that company on side B. Removing
 *           the member detaches the history, never handing it to another user.
 * Each side's delivered and read marks are message numbers within this pair.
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
    // The composite FK clears only this column on deletion (private_client_chats_fk).
    clientUserId: uuid("client_user_id"),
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
    index("chats_client_member_idx").on(t.agencyId, t.clientUserId),
    uniqueIndex("chats_client_key")
      .on(t.agencyId, t.clientAccountId, t.clientUserId, t.staffUserId)
      .where(sql`${t.kind} = 'client' and ${t.clientUserId} is not null`),
    check("chats_kind_check", sql`${t.kind} in ('staff', 'client')`),
    check(
      "chats_sides_check",
      sql`(${t.kind} = 'staff' and ${t.peerUserId} is not null and ${t.clientAccountId} is null and ${t.clientUserId} is null and ${t.staffUserId} < ${t.peerUserId})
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
