import { chatEventSchema, type ChatEvent } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { messagesApi } from "../messages-api";
import { MESSAGES } from "../messages-queries";
import { applyChatEvent } from "./apply-chat-event";
import { toastNewMessage } from "./new-message-toast";

const STREAM_URL = "/api/messages/stream";

function parse(data: string): ChatEvent | null {
  try {
    const parsed = chatEventSchema.safeParse(JSON.parse(data));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * A message from them has reached this browser: their side shows two grey ticks.
 * Best effort: reading the chat later moves the same mark further.
 */
function acknowledge(event: ChatEvent): void {
  if (event.type !== "message.created" || event.message.sender.mine) return;
  const { chatId, seq } = event.message;
  messagesApi.mark(chatId, { seq, read: false }).catch(() => undefined);
}

/**
 * Listens for live chat events anywhere in the portal, for someone who uses
 * Messages: the badge, ticks and toasts stay current on every page. The
 * browser reconnects by itself after a drop; whatever was missed is loaded again.
 */
export function useMessagesStream(enabled: boolean): void {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { t } = useTranslation();
  useEffect(() => {
    if (!enabled) return;
    const isWatching = (chatId: string) => {
      const { pathname, search } = router.state.location;
      const onChat = pathname === "/messages" && (search as { chat?: string }).chat === chatId;
      return onChat && document.visibilityState === "visible";
    };
    const open = (chatId: string) =>
      void router.navigate({ to: "/messages", search: { chat: chatId } });
    const source = new EventSource(STREAM_URL);
    let reconnecting = false;
    source.onopen = () => {
      if (reconnecting) void queryClient.invalidateQueries({ queryKey: MESSAGES });
      reconnecting = true;
    };
    source.onmessage = ({ data }: MessageEvent<string>) => {
      const event = parse(data);
      if (!event) return;
      applyChatEvent(queryClient, event);
      acknowledge(event);
      toastNewMessage(event, { isWatching, open, t });
    };
    return () => source.close();
  }, [enabled, queryClient, router, t]);
}
