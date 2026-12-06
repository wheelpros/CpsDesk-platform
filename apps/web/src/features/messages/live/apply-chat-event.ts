import type { ChatEvent } from "@cpsdesk/contracts";
import type { QueryClient } from "@tanstack/react-query";
import { chatListQuery, MESSAGES, refreshInbox, threadQuery } from "../messages-queries";
import { withMessage, withPresence, withTheirMarks, type ThreadData } from "./thread-cache";
import { noteTyping, stopTyping } from "../state/typing-store";

function updateThread(
  queryClient: QueryClient,
  chatId: string,
  change: (data: ThreadData) => ThreadData,
) {
  queryClient.setQueryData(threadQuery(chatId).queryKey, (data) => data && change(data));
}

/** Brings what is cached up to date with one live event. */
export function applyChatEvent(queryClient: QueryClient, event: ChatEvent): void {
  switch (event.type) {
    case "message.created":
    case "message.changed": {
      const { message } = event;
      updateThread(queryClient, message.chatId, (data) => withMessage(data, message));
      if (!message.sender.mine) stopTyping(message.chatId);
      void refreshInbox(queryClient);
      return;
    }
    case "chat.marks":
      updateThread(queryClient, event.chatId, (data) => withTheirMarks(data, event));
      void queryClient.invalidateQueries({ queryKey: chatListQuery.queryKey });
      return;
    case "chat.typing":
      noteTyping(event.chatId, event.name);
      return;
    case "presence":
      queryClient.setQueriesData<ThreadData>(
        { queryKey: [...MESSAGES, "thread"] },
        (data) => data && withPresence(data, event),
      );
  }
}
