import { chatEventSchema, type ChatEvent } from "@cpsdesk/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { messagesApi } from "../messages-api";
import { MESSAGES } from "../messages-queries";
import { applyChatEvent } from "./apply-chat-event";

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
 * Listens for live chat events while Messages is open. The browser reconnects
 * by itself after a drop; whatever was missed meanwhile is loaded again.
 */
export function useMessagesStream(): void {
  const queryClient = useQueryClient();
  useEffect(() => {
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
    };
    return () => source.close();
  }, [queryClient]);
}
