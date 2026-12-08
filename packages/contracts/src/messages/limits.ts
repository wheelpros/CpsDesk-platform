export const MESSAGE_MAX_LENGTH = 2000;
/** How long the sender may still edit or delete a message. */
export const MESSAGE_EDIT_WINDOW_MINUTES = 5;
/** Messages per page when scrolling back through a chat. */
export const MESSAGE_PAGE_SIZE = 50;
export const MESSAGE_SEARCH_MIN_LENGTH = 2;
export const MESSAGE_SEARCH_MAX_LENGTH = 100;
export const MESSAGE_SEARCH_LIMIT = 30;
/** What the list shows of the last message. */
export const MESSAGE_PREVIEW_LENGTH = 120;

export const CHAT_KINDS = ["staff", "client"] as const;
/** Portal items a message can point at. */
export const MESSAGE_LINK_TYPES = ["project", "phase", "post", "form"] as const;
export type MessageLinkType = (typeof MESSAGE_LINK_TYPES)[number];
/** Items of each kind the # picker offers at a time. */
export const LINK_OPTIONS_PER_TYPE = 5;
export const MUTE_DURATIONS = ["8h", "1w", "always", "off"] as const;
export type MuteDuration = (typeof MUTE_DURATIONS)[number];
/** A chat muted "always" is muted until this date, so one column covers every mute. */
export const MUTED_ALWAYS_UNTIL = "9999-12-31T00:00:00.000Z";
/** Ticks on your own message: sent, delivered to their device, read. */
export const MESSAGE_STATUSES = ["sent", "delivered", "read"] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];
/**
 * Who the other side is, as the person reading sees them. A former account
 * manager's chat stays for the client to read and can't take new messages.
 */
export const CHAT_COUNTERPARTS = [
  "colleague",
  "director",
  "account_manager",
  "former_account_manager",
  "client",
] as const;
