import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo, useRef } from "react";
import { messagesOf } from "../live/thread-cache";
import { threadQuery } from "../messages-queries";

/** One chat's pages, flattened oldest first, with the newest page's chat, marks and presence. */
export function useThread(chatId: string) {
  const query = useInfiniteQuery(threadQuery(chatId));
  const messages = useMemo(() => (query.data ? messagesOf(query.data) : []), [query.data]);
  return { query, newest: query.data?.pages[0], messages };
}

/**
 * The first message that was unread when the chat opened. It stays put while
 * the chat is open, so the line doesn't jump as the messages get read.
 */
export function useUnreadFrom(newest: ReturnType<typeof useThread>["newest"]): number | null {
  const at = useRef<number | null | undefined>(undefined);
  if (at.current === undefined && newest) {
    const lastSeq = newest.items.at(-1)?.seq ?? 0;
    at.current = newest.chat.unread > 0 ? lastSeq - newest.chat.unread + 1 : null;
  }
  return at.current ?? null;
}
