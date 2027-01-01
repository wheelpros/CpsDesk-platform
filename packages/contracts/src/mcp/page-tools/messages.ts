import { z } from "zod";
import type { AccessScope } from "../../connected-apps/access";
import { messagePerson } from "../../messages/mcp";
import { messageSearchHitSchema } from "../../messages/replies";
import {
  editMessageSchema,
  messageSearchQuerySchema,
  messageSettingsSchema,
  muteChatSchema,
} from "../../messages/requests";
import { readPage, readPageOf, recordId } from "../paging";

export const messageReads = {
  search_messages: "messages:read",
  get_message_settings: "chat_management:write",
} as const satisfies Record<string, AccessScope>;
export const messageChanges = {
  edit_my_message: "chat_management:write",
  delete_my_message: "chat_management:write",
  mute_chat: "chat_management:write",
  set_message_settings: "chat_management:write",
} as const satisfies Record<string, AccessScope>;

export const messageSearchInput = messageSearchQuerySchema.extend({ page: readPage }).strict();
export const messageSearchOutput = readPageOf(
  messageSearchHitSchema.extend({ counterpart: messagePerson }),
);

export const messageSettingsInput = z.strictObject({});
export const messageSettingsOutput = messageSettingsSchema;

const target = z.strictObject({ chatId: recordId, id: recordId });
export const messageChangeInputs = {
  edit_my_message: target.extend(editMessageSchema.shape),
  delete_my_message: target,
  mute_chat: muteChatSchema.extend({ id: recordId }).strict(),
  set_message_settings: messageSettingsSchema.strict(),
} satisfies Record<keyof typeof messageChanges, z.ZodObject>;
