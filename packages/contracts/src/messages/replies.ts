/* What Messages answers with. */
import { z } from "zod";
import { listOf } from "../shared/paging";
import { CHAT_COUNTERPARTS, CHAT_KINDS, MESSAGE_LINK_TYPES, MESSAGE_STATUSES } from "./limits";

/** The other side of a chat: a person, or a client company that its owner speaks for. */
export const chatCounterpartSchema = z.object({
  role: z.enum(CHAT_COUNTERPARTS),
  name: z.string(),
  /** The staff member's id; null for a client company. */
  userId: z.uuid().nullable(),
  clientId: z.uuid().nullable(),
  photoUrl: z.string().nullable(),
});
export type ChatCounterpart = z.infer<typeof chatCounterpartSchema>;

export const chatSummarySchema = z.object({
  id: z.uuid(),
  kind: z.enum(CHAT_KINDS),
  counterpart: chatCounterpartSchema,
  /** A former account manager's chat: the client can read it, nobody can write. */
  readOnly: z.boolean(),
  lastMessage: z
    .object({
      preview: z.string(),
      at: z.iso.datetime(),
      mine: z.boolean(),
      deleted: z.boolean(),
      status: z.enum(MESSAGE_STATUSES).nullable(),
    })
    .nullable(),
  unread: z.number().int().nonnegative(),
  mutedUntil: z.iso.datetime().nullable(),
});
export type ChatSummary = z.infer<typeof chatSummarySchema>;

export const chatListSchema = listOf(chatSummarySchema);
export type ChatList = z.infer<typeof chatListSchema>;

/** Someone the viewer may start a chat with. */
export const chatContactSchema = chatCounterpartSchema.extend({
  /** Their chat, when one exists already. */
  chatId: z.uuid().nullable(),
});
export type ChatContact = z.infer<typeof chatContactSchema>;
export const chatContactsSchema = listOf(chatContactSchema);

/** A portal item a message points at; title is null when the reader can't open it. */
export const messageLinkCardSchema = z.object({
  type: z.enum(MESSAGE_LINK_TYPES),
  id: z.uuid(),
  /** A phase's project, for its address; null for anything else. */
  projectId: z.uuid().nullable(),
  title: z.string().nullable(),
});
export type MessageLinkCard = z.infer<typeof messageLinkCardSchema>;

/** Something the writer may link, from the # picker. */
export const linkOptionSchema = messageLinkCardSchema.extend({ title: z.string() });
export type LinkOption = z.infer<typeof linkOptionSchema>;
export const linkOptionsSchema = listOf(linkOptionSchema);

export const messageSchema = z.object({
  id: z.uuid(),
  chatId: z.uuid(),
  seq: z.number().int().positive(),
  sender: z.object({ id: z.uuid(), name: z.string(), mine: z.boolean() }),
  /** Empty once deleted. */
  body: z.string(),
  createdAt: z.iso.datetime(),
  editedAt: z.iso.datetime().nullable(),
  deleted: z.boolean(),
  replyTo: z
    .object({
      id: z.uuid(),
      senderName: z.string(),
      preview: z.string(),
      deleted: z.boolean(),
    })
    .nullable(),
  link: messageLinkCardSchema.nullable(),
  /** Ticks on the viewer's own messages; null on theirs. */
  status: z.enum(MESSAGE_STATUSES).nullable(),
  /** Until when the sender may still edit or delete it; null when they can't. */
  changeableUntil: z.iso.datetime().nullable(),
  /** The sender's own id for the send, so their browser can match it to what it queued; null for the other side. */
  clientRef: z.uuid().nullable(),
});
export type Message = z.infer<typeof messageSchema>;

/** A staff member's chat with one client, for the client's profile. */
export const clientChatPreviewSchema = z.object({
  /** Null until either side has written. */
  chat: chatSummarySchema.nullable(),
  /** The latest few messages, oldest first. */
  recent: z.array(messageSchema),
});
export type ClientChatPreview = z.infer<typeof clientChatPreviewSchema>;

export const chatPageSchema = z.object({
  chat: chatSummarySchema,
  items: z.array(messageSchema),
  /** Pass as ?before= for older messages; null at the start of the chat. */
  before: z.number().int().positive().nullable(),
  /** How far the other side has received and read, by message number. */
  theirs: z.object({ delivered: z.number().int(), read: z.number().int() }),
  /** The person on the other side (a company's owner); null when nobody can answer. */
  presence: z
    .object({ userId: z.uuid(), online: z.boolean(), lastSeenAt: z.iso.datetime().nullable() })
    .nullable(),
});
export type ChatPage = z.infer<typeof chatPageSchema>;

export const messageSearchHitSchema = z.object({
  chatId: z.uuid(),
  counterpart: chatCounterpartSchema,
  messageId: z.uuid(),
  seq: z.number().int().positive(),
  senderName: z.string(),
  /** The text around the match. */
  snippet: z.string(),
  at: z.iso.datetime(),
});
export type MessageSearchHit = z.infer<typeof messageSearchHitSchema>;
export const messageSearchSchema = listOf(messageSearchHitSchema);

export const messageSettingsReplySchema = z.object({ emailUnread: z.boolean() });
export type MessageSettings = z.infer<typeof messageSettingsReplySchema>;

/** The server's public key, for the browser to subscribe with; null when push is off. */
export const pushKeySchema = z.object({ publicKey: z.string().nullable() });
export type PushKey = z.infer<typeof pushKeySchema>;
