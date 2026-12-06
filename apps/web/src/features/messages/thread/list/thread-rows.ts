import type { Message } from "@cpsdesk/contracts";
import { dayKey } from "../../format/chat-time";

export type ThreadRow =
  | { kind: "day"; key: string; at: string }
  | { kind: "unread"; key: "unread" }
  /** follows: the same sender wrote the message just before, on the same day. */
  | { kind: "message"; key: string; message: Message; follows: boolean };

/**
 * A chat's messages with a line at each new day, and one above the first
 * message that was unread when the chat was opened.
 */
export function threadRows(messages: readonly Message[], unreadFrom: number | null): ThreadRow[] {
  const rows: ThreadRow[] = [];
  let previous: Message | undefined;
  let unreadShown = false;
  for (const message of messages) {
    const day = dayKey(message.createdAt);
    const newDay = !previous || dayKey(previous.createdAt) !== day;
    if (newDay) rows.push({ kind: "day", key: `day-${day}`, at: message.createdAt });
    const isFirstUnread =
      !unreadShown && unreadFrom !== null && message.seq >= unreadFrom && !message.sender.mine;
    if (isFirstUnread) {
      rows.push({ kind: "unread", key: "unread" });
      unreadShown = true;
    }
    const follows = !newDay && !isFirstUnread && previous?.sender.id === message.sender.id;
    rows.push({ kind: "message", key: message.id, message, follows });
    previous = message;
  }
  return rows;
}
