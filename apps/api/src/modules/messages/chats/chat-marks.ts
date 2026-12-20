import type { Message } from "@cpsdesk/contracts";
import type { ChatSide } from "../access/chat-rules";
import type { ChatRow } from "./chats.repository";

export interface SideMarks {
  delivered: number;
  read: number;
}

export function marksOf(chat: ChatRow, side: ChatSide): SideMarks {
  return side === "a"
    ? { delivered: chat.aDeliveredSeq, read: chat.aReadSeq }
    : { delivered: chat.bDeliveredSeq, read: chat.bReadSeq };
}

/** The ticks on a message, from how far the other side has received and read. */
export function statusOf(seq: number, theirs: SideMarks): NonNullable<Message["status"]> {
  if (theirs.read >= seq) return "read";
  return theirs.delivered >= seq ? "delivered" : "sent";
}
