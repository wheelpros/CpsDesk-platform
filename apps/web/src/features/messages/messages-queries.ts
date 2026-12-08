import type { ChatPage } from "@cpsdesk/contracts";
import { infiniteQueryOptions, queryOptions, type QueryClient } from "@tanstack/react-query";
import { shellCountsQuery } from "@/app/shell/shell-queries";
import { messagesApi } from "./messages-api";

/** Every Messages query starts with this key. */
export const MESSAGES = ["messages"] as const;

export const chatListQuery = queryOptions({
  queryKey: [...MESSAGES, "chats"],
  queryFn: messagesApi.chats,
});

export const contactsQuery = queryOptions({
  queryKey: [...MESSAGES, "contacts"],
  queryFn: messagesApi.contacts,
});

/** Messages holding these words, in the viewer's chats. */
export const messageSearchQuery = (words: string) =>
  queryOptions({
    queryKey: [...MESSAGES, "search", words],
    queryFn: () => messagesApi.search(words),
  });

export const messageSettingsQuery = queryOptions({
  queryKey: [...MESSAGES, "settings"],
  queryFn: messagesApi.settings,
});

export const pushKeyQuery = queryOptions({
  queryKey: [...MESSAGES, "push-key"],
  queryFn: messagesApi.pushKey,
  staleTime: Infinity,
});

/** What the # picker offers for the words typed. */
export const linkOptionsQuery = (search: string) =>
  queryOptions({
    queryKey: [...MESSAGES, "link-options", search],
    queryFn: () => messagesApi.linkOptions(search),
  });

const CLIENT_CHATS = [...MESSAGES, "client-chat"] as const;

/** The viewer's own chat with a client, for the client's profile. */
export const clientChatQuery = (clientId: string) =>
  queryOptions({
    queryKey: [...CLIENT_CHATS, clientId],
    queryFn: () => messagesApi.clientChat(clientId),
  });

/** One chat, newest page first; each next page reaches further back. */
export const threadQuery = (chatId: string) =>
  infiniteQueryOptions({
    queryKey: [...MESSAGES, "thread", chatId],
    queryFn: ({ pageParam }) => messagesApi.page(chatId, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (page: ChatPage) => page.before ?? undefined,
  });

/** The chat lists and the menu badge, after anything that moves unread counts or previews. */
export async function refreshInbox(queryClient: QueryClient): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: chatListQuery.queryKey }),
    queryClient.invalidateQueries({ queryKey: CLIENT_CHATS }),
    queryClient.invalidateQueries({ queryKey: shellCountsQuery.queryKey }),
  ]);
}
