import type { Message } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { messagesApi } from "../messages-api";
import { refreshInbox } from "../messages-queries";

/**
 * While the chat is on screen, their newest message counts as read: their
 * ticks turn blue and the unread counts clear. A hidden tab reads nothing.
 */
export function useMarkRead(chatId: string, messages: readonly Message[]): void {
  const queryClient = useQueryClient();
  const marked = useRef(0);
  const newestTheirs = messages.findLast((message) => !message.sender.mine)?.seq ?? 0;

  useEffect(() => {
    function mark() {
      if (document.visibilityState !== "visible" || newestTheirs <= marked.current) return;
      marked.current = newestTheirs;
      messagesApi
        .mark(chatId, { seq: newestTheirs, read: true })
        .then(() => refreshInbox(queryClient))
        .catch(() => {
          marked.current = 0;
        });
    }
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [chatId, newestTheirs, queryClient]);
}
