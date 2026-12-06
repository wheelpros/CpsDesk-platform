import type { ChatPage, MessageStatus } from "@cpsdesk/contracts";

/** Where one of your messages stands, by how far the other side has received and read. */
export function statusFor(seq: number, theirs: ChatPage["theirs"]): MessageStatus {
  if (seq <= theirs.read) return "read";
  return seq <= theirs.delivered ? "delivered" : "sent";
}
