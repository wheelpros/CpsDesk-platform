import type { NotificationItem } from "@cpsdesk/contracts";

/** Kinds that can be about a client's meeting request before it has a time. */
const MAY_LACK_TIME: ReadonlySet<string> = new Set(["meetings.requested", "meetings.declined"]);

/** The sentence for a notice; a request without a time has its own wording. */
export function sentenceKeyOf({ type, params }: Pick<NotificationItem, "type" | "params">): string {
  const untimed = MAY_LACK_TIME.has(type) && !params.startsAt;
  return `notifications.kinds.${type}${untimed ? "_untimed" : ""}`;
}
