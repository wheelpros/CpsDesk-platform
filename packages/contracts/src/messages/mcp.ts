import { z } from "zod";
import { readPage, readPageOf, recordInput } from "../mcp/paging";
import { chatSummarySchema, chatContactSchema, messageSchema } from "./replies";
export const messagePerson = chatContactSchema.pick({
  name: true,
  userId: true,
  clientId: true,
  role: true,
  clientRole: true,
  jobTitle: true,
  company: true,
});
export const contactsOutput = readPageOf(
  messagePerson.extend({ chatId: chatContactSchema.shape.chatId }),
);
export const chatsOutput = readPageOf(
  chatSummarySchema
    .pick({ id: true, kind: true, unread: true, readOnly: true })
    .extend({ counterpart: messagePerson }),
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

export const clientChatsInput = z.strictObject({ page: readPage, memberId: z.uuid().optional() });
export const clientThreadInput = threadInput.extend({
  // A null member identifies detached history only.
  memberId: recordInput.shape.id.nullable(),
});
export const clientThreadOutput = threadOutput.extend({ counterpart: messagePerson });
