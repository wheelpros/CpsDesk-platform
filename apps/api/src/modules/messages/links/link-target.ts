import { ForbiddenException, NotFoundException } from "@nestjs/common";
import type { LinkOption, MessageLinkCard, MessageLinkType } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";

/**
 * One kind of portal item a message can point at. Each asks its own module,
 * so a link shows exactly what that module would show the reader.
 */
export interface LinkTarget {
  readonly type: MessageLinkType;
  /** The item as this person sees it; null when they can't open it. */
  card(agencyId: string, user: UserRow, id: string): Promise<MessageLinkCard | null>;
  /** Items this person may open whose title holds the search, newest first. */
  options(agencyId: string, user: UserRow, search: string): Promise<LinkOption[]>;
}

export const LINK_TARGETS = Symbol("LINK_TARGETS");

/** A module's "not yours" or "not there" both mean the reader can't open it. */
export async function unlessHidden<T>(lookup: Promise<T>): Promise<T | null> {
  try {
    return await lookup;
  } catch (error) {
    if (error instanceof NotFoundException || error instanceof ForbiddenException) return null;
    throw error;
  }
}
