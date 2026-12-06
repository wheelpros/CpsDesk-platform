import type { Message, MessageLinkCard } from "@cpsdesk/contracts";

/** One portal item, whichever message or list it came from. */
export const linkKey = (link: Pick<MessageLinkCard, "type" | "id">) => `${link.type}:${link.id}`;

/** Each item linked in the loaded messages once, the latest first. */
export function linkedIn(messages: readonly Message[]): MessageLinkCard[] {
  const seen = new Map<string, MessageLinkCard>();
  for (const { link } of [...messages].reverse()) {
    if (link && !seen.has(linkKey(link))) seen.set(linkKey(link), link);
  }
  return [...seen.values()];
}
