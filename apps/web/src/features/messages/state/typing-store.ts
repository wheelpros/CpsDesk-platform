import { createKeyedStore } from "./keyed-store";

/** How long "typing…" stays after the last sign; the sender repeats it while typing. */
const TYPING_SHOWS_MS = 5_000;

const typingIn = createKeyedStore<string | null>(null);
const timers = new Map<string, ReturnType<typeof setTimeout>>();

/** Someone in this chat is typing; it fades unless they keep going. */
export function noteTyping(chatId: string, name: string): void {
  clearTimeout(timers.get(chatId));
  timers.set(
    chatId,
    setTimeout(() => stopTyping(chatId), TYPING_SHOWS_MS),
  );
  typingIn.set(chatId, name);
}

/** Their message arrived, so they have stopped. */
export function stopTyping(chatId: string): void {
  clearTimeout(timers.get(chatId));
  timers.delete(chatId);
  typingIn.remove(chatId);
}

/** Who is typing in this chat right now, if anyone. */
export const useTypingIn = (chatId: string): string | null => typingIn.use(chatId);
