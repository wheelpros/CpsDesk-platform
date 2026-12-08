import {
  chatContactsSchema,
  chatListSchema,
  chatPageSchema,
  chatSummarySchema,
  clientChatPreviewSchema,
  linkOptionsSchema,
  messageSearchSchema,
  messageSettingsReplySchema,
  pushKeySchema,
  messageSchema,
  type ChatList,
  type ChatPage,
  type ChatSummary,
  type EditMessage,
  type MarkChat,
  type MessageSettings,
  type MuteChat,
  type PushSubscriptionInput,
  type PushUnsubscribe,
  type Message,
  type OpenChat,
  type SendMessage,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { request, send } from "@/shared/lib/api";

const nothing = z.null();
const chatPath = (chatId: string) => `/messages/chats/${chatId}`;

/** Messages: the chat list, one chat's pages, and the writes in a chat. */
export const messagesApi = {
  chats: (): Promise<ChatList> => request(chatListSchema, "/messages/chats"),
  contacts: () => request(chatContactsSchema, "/messages/contacts"),
  open: (input: OpenChat): Promise<ChatSummary> =>
    request(chatSummarySchema, "/messages/chats", send("POST", input)),

  page: (chatId: string, before?: number): Promise<ChatPage> =>
    request(chatPageSchema, before ? `${chatPath(chatId)}?before=${before}` : chatPath(chatId)),
  send: (chatId: string, input: SendMessage): Promise<Message> =>
    request(messageSchema, `${chatPath(chatId)}/messages`, send("POST", input)),
  edit: (chatId: string, messageId: string, input: EditMessage): Promise<Message> =>
    request(messageSchema, `${chatPath(chatId)}/messages/${messageId}`, send("PATCH", input)),
  remove: (chatId: string, messageId: string): Promise<Message> =>
    request(messageSchema, `${chatPath(chatId)}/messages/${messageId}`, send("DELETE")),
  mark: (chatId: string, input: MarkChat) =>
    request(nothing, `${chatPath(chatId)}/marks`, send("POST", input)),
  mute: (chatId: string, input: MuteChat): Promise<ChatSummary> =>
    request(chatSummarySchema, `${chatPath(chatId)}/mute`, send("PUT", input)),
  typing: (chatId: string) => request(nothing, `${chatPath(chatId)}/typing`, send("POST")),

  settings: () => request(messageSettingsReplySchema, "/messages/settings"),
  saveSettings: (input: MessageSettings) =>
    request(messageSettingsReplySchema, "/messages/settings", send("PUT", input)),
  pushKey: () => request(pushKeySchema, "/messages/push/key"),
  subscribePush: (input: PushSubscriptionInput) =>
    request(nothing, "/messages/push/subscription", send("PUT", input)),
  unsubscribePush: (input: PushUnsubscribe) =>
    request(nothing, "/messages/push/subscription", send("DELETE", input)),

  search: (words: string) =>
    request(messageSearchSchema, `/messages/search?${new URLSearchParams({ q: words })}`),
  linkOptions: (search: string) =>
    request(linkOptionsSchema, `/messages/link-options?${new URLSearchParams({ q: search })}`),
  clientChat: (clientId: string) =>
    request(clientChatPreviewSchema, `/messages/clients/${clientId}/chat`),
};
