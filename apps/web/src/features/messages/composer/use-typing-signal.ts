import { useRef } from "react";
import { messagesApi } from "../messages-api";

/** Under the time "typing…" shows on their side, so it stays up while the person types. */
const SIGNAL_EVERY_MS = 3_000;

/** Tells the other side someone is typing, at most every few seconds. Best effort. */
export function useTypingSignal(chatId: string): () => void {
  const lastSent = useRef(0);
  return () => {
    const now = Date.now();
    if (now - lastSent.current < SIGNAL_EVERY_MS) return;
    lastSent.current = now;
    messagesApi.typing(chatId).catch(() => undefined);
  };
}
