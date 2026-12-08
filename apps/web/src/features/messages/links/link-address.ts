import type { MessageLinkCard } from "@cpsdesk/contracts";
import type { LinkProps } from "@tanstack/react-router";

type Address = Pick<LinkProps, "to" | "params" | "search">;

/** Where a linked item opens for this reader: a client answers a form, staff read it from the list. */
export function linkAddress(card: MessageLinkCard, isClient: boolean): Address | null {
  switch (card.type) {
    case "project":
      return { to: "/projects/$id", params: { id: card.id } };
    case "phase":
      return card.projectId
        ? { to: "/projects/$id/phases/$phaseId", params: { id: card.projectId, phaseId: card.id } }
        : null;
    case "post":
      return { to: "/content/$id", params: { id: card.id } };
    case "form":
      return isClient
        ? { to: "/forms/$id/answer", params: { id: card.id } }
        : { to: "/forms", search: { open: card.id } };
  }
}
