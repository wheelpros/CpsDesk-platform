import { Inject, Injectable } from "@nestjs/common";
import type { LinkOption, MessageLink, MessageLinkCard, MessageLinkType } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { MessagingViewerService } from "../access/messaging-viewer";
import { LINK_TARGETS, type LinkTarget } from "./link-target";

export const linkKey = (link: MessageLink) => `${link.type}:${link.id}`;

/** Links to portal items: checked for the writer, shown to each reader as they may see them. */
@Injectable()
export class MessageLinksService {
  private readonly targets: ReadonlyMap<MessageLinkType, LinkTarget>;

  constructor(
    @Inject(LINK_TARGETS) targets: readonly LinkTarget[],
    private readonly viewers: MessagingViewerService,
  ) {
    this.targets = new Map(targets.map((target) => [target.type, target]));
  }

  /** The item as this reader sees it; without a title when they can't open it. */
  async cardFor(agencyId: string, user: UserRow, link: MessageLink): Promise<MessageLinkCard> {
    const card = await this.targetOf(link.type).card(agencyId, user, link.id);
    return card ?? { ...link, projectId: null, title: null };
  }

  /** Each distinct link once, keyed by linkKey. */
  async cardsFor(
    agencyId: string,
    user: UserRow,
    links: readonly MessageLink[],
  ): Promise<Map<string, MessageLinkCard>> {
    const distinct = new Map(links.map((link) => [linkKey(link), link]));
    const cards = await Promise.all(
      [...distinct.values()].map((link) => this.cardFor(agencyId, user, link)),
    );
    return new Map(cards.map((card) => [linkKey(card), card]));
  }

  /** A writer may only point at what they can open; anything else is the usual 404. */
  async check(agencyId: string, user: UserRow, link: MessageLink): Promise<void> {
    const card = await this.targetOf(link.type).card(agencyId, user, link.id);
    if (!card) throw notFound();
  }

  /** For someone who may use Messages: what they could link, a few of each kind. */
  async options(agencyId: string, user: UserRow, search: string): Promise<LinkOption[]> {
    await this.viewers.of(agencyId, user);
    const lists = await Promise.all(
      [...this.targets.values()].map((target) => target.options(agencyId, user, search)),
    );
    return lists.flat();
  }

  private targetOf(type: MessageLinkType): LinkTarget {
    const target = this.targets.get(type);
    if (!target) throw new Error(`No link target for ${type}`);
    return target;
  }
}
