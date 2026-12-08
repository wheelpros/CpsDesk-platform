import type { Message } from "@cpsdesk/contracts";

/** What the message box is doing besides a plain new message. */
export type ComposerMode =
  { kind: "reply"; message: Message } | { kind: "edit"; message: Message } | null;
