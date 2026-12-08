/*
 * What the live stream sends. Each event names its chat; the browser applies
 * it to the chat's cached page and the chat list.
 */
import { z } from "zod";
import { messageSchema } from "./replies";

export const chatEventSchema = z.discriminatedUnion("type", [
  /** muted: the reader has muted the chat, so no toast. */
  z.object({ type: z.literal("message.created"), message: messageSchema, muted: z.boolean() }),
  z.object({ type: z.literal("message.changed"), message: messageSchema }),
  /** The other side has received or read up to these message numbers. */
  z.object({
    type: z.literal("chat.marks"),
    chatId: z.uuid(),
    delivered: z.number().int(),
    read: z.number().int(),
  }),
  z.object({ type: z.literal("chat.typing"), chatId: z.uuid(), name: z.string() }),
  z.object({
    type: z.literal("presence"),
    userId: z.uuid(),
    online: z.boolean(),
    lastSeenAt: z.iso.datetime().nullable(),
  }),
]);
export type ChatEvent = z.infer<typeof chatEventSchema>;
