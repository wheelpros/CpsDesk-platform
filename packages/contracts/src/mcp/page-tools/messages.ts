import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { messagePerson } from "../../messages/mcp";
import { messageSearchHitSchema } from "../../messages/replies";
import {
  editMessageSchema,
  messageSearchQuerySchema,
  muteChatSchema,
} from "../../messages/requests";
import { readPage, readPageOf, recordId } from "../paging";

export const messageReads = {
  search_messages: "messages:read",
} as const satisfies Record<string, AccessScope>;
export const messageChanges = {
  edit_my_message: "chat_management:write",
  delete_my_message: "chat_management:write",
  mute_chat: "chat_management:write",
} as const satisfies Record<string, AccessScope>;

export const messageSearchInput = messageSearchQuerySchema.extend({ page: readPage }).strict();
export const messageSearchOutput = readPageOf(
  messageSearchHitSchema.extend({ counterpart: messagePerson }),
);

const target = z.strictObject({ chatId: recordId, id: recordId });
export const messageChangeInputs = {
  edit_my_message: target.extend(editMessageSchema.shape),
  delete_my_message: target,
  mute_chat: muteChatSchema.extend({ id: recordId }).strict(),
} satisfies Record<keyof typeof messageChanges, z.ZodObject>;
