/* What people send to Messages. */
import { z } from "zod";
import {
  MESSAGE_LINK_TYPES,
  MESSAGE_MAX_LENGTH,
  MESSAGE_SEARCH_MAX_LENGTH,
  MESSAGE_SEARCH_MIN_LENGTH,
  MUTE_DURATIONS,
} from "./limits";

const bodySchema = z
  .string()
  .trim()
  .min(1, "Write a message first.")
  .max(MESSAGE_MAX_LENGTH, `Keep it to ${MESSAGE_MAX_LENGTH} characters.`);

/** A chat with a colleague or the Director, or, for staff, with a client company. */
export const openChatSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("person"), userId: z.uuid() }),
  z.object({ kind: z.literal("client"), clientId: z.uuid() }),
]);
export type OpenChat = z.infer<typeof openChatSchema>;

export const messageLinkSchema = z.object({
  type: z.enum(MESSAGE_LINK_TYPES),
  id: z.uuid(),
});
export type MessageLink = z.infer<typeof messageLinkSchema>;

/** clientRef is the sender's own id for this send, so a retry lands once. */
export const sendMessageSchema = z.object({
  body: bodySchema,
  replyToId: z.uuid().nullable(),
  link: messageLinkSchema.nullable(),
  clientRef: z.uuid(),
});
export type SendMessage = z.infer<typeof sendMessageSchema>;

export const editMessageSchema = z.object({ body: bodySchema });
export type EditMessage = z.infer<typeof editMessageSchema>;

/** Everything up to this message number has reached the reader, or been read. */
export const markChatSchema = z.object({
  seq: z.number().int().nonnegative(),
  read: z.boolean(),
});
export type MarkChat = z.infer<typeof markChatSchema>;

export const muteChatSchema = z.object({ duration: z.enum(MUTE_DURATIONS) });
export type MuteChat = z.infer<typeof muteChatSchema>;

/** ?before= pages back from a message number; left out, the newest page. */
export const messagesPageQuerySchema = z.object({
  before: z.coerce.number().int().positive().optional(),
});
export type MessagesPageQuery = z.infer<typeof messagesPageQuerySchema>;

/** ?q= in the # picker; empty lists the newest items. */
export const linkOptionsQuerySchema = z.object({
  q: z.string().trim().max(MESSAGE_SEARCH_MAX_LENGTH).catch(""),
});
export type LinkOptionsQuery = z.infer<typeof linkOptionsQuerySchema>;

export const messageSearchQuerySchema = z.object({
  q: z.string().trim().min(MESSAGE_SEARCH_MIN_LENGTH).max(MESSAGE_SEARCH_MAX_LENGTH),
});
export type MessageSearchQuery = z.infer<typeof messageSearchQuerySchema>;

/** A browser's push subscription, as PushSubscription.toJSON() gives it. */
export const pushSubscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(1000),
  keys: z.object({
    p256dh: z.string().min(1).max(200),
    auth: z.string().min(1).max(100),
  }),
});
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

/** The browser that no longer wants push, by its address. */
export const pushUnsubscribeSchema = pushSubscriptionSchema.pick({ endpoint: true });
export type PushUnsubscribe = z.infer<typeof pushUnsubscribeSchema>;

export const messageSettingsSchema = z.object({ emailUnread: z.boolean() });
export type MessageSettingsInput = z.infer<typeof messageSettingsSchema>;
