import { z } from "zod";
import { readPageOf, recordInput } from "../mcp/paging";
import { chatSummarySchema, chatContactSchema, messageSchema } from "./replies";
const other = chatContactSchema.pick({ name: true, userId: true, clientId: true, role: true });
export const contactsOutput = readPageOf(other.extend({ chatId: chatContactSchema.shape.chatId }));
export const chatsOutput = readPageOf(
  chatSummarySchema
    .pick({ id: true, kind: true, unread: true, readOnly: true })
    .extend({ counterpart: other }),
);
export const threadInput = recordInput.extend({
  before: z.int().positive().max(2147483647).optional(),
});
export const threadOutput = z.strictObject({
  items: z
    .array(
      messageSchema.pick({
        id: true,
        seq: true,
        sender: true,
        body: true,
        deleted: true,
        createdAt: true,
      }),
    )
    .max(10),
  before: z.int().nullable(),
});
