import type { LinkOption, Message } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errorMessage } from "@/shared/lib/error-message";
import { withMessage } from "../live/thread-cache";
import { messagesApi } from "../messages-api";
import { refreshInbox, threadQuery } from "../messages-queries";
import { queue, setFailed, settle, type OutgoingMessage } from "../state/outbox";

/**
 * Sends at once into the outbox, so the message shows with a clock while it
 * travels; a failure stays there with a retry that reuses the same clientRef.
 */
export function useSendMessage(chatId: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  async function deliver(item: OutgoingMessage) {
    try {
      const message = await messagesApi.send(chatId, {
        body: item.body,
        replyToId: item.replyTo?.id ?? null,
        link: item.link && { type: item.link.type, id: item.link.id },
        clientRef: item.clientRef,
      });
      queryClient.setQueryData(
        threadQuery(chatId).queryKey,
        (data) => data && withMessage(data, message),
      );
      settle(chatId, item.clientRef);
      void refreshInbox(queryClient);
    } catch (error) {
      setFailed(chatId, item.clientRef, true);
      toast.error(errorMessage(error, t, {}, "messages.errors.sendFailed"));
    }
  }

  return {
    send(body: string, replyTo: Message | null, link: LinkOption | null) {
      const item: OutgoingMessage = {
        clientRef: crypto.randomUUID(),
        chatId,
        body,
        replyTo,
        link,
        createdAt: new Date().toISOString(),
        failed: false,
      };
      queue(item);
      void deliver(item);
    },
    retry(item: OutgoingMessage) {
      setFailed(chatId, item.clientRef, false);
      void deliver(item);
    },
  };
}
