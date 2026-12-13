import { Injectable } from "@nestjs/common";
import type { Message, MessageLink } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { linkKey, MessageLinksService } from "../links/message-links.service";
import { linkOf, messageOf, type ThreadContext } from "./message-view";
import type { ThreadMessage } from "./thread.repository";

/** Messages as one reader sees them, with each link's title as that reader may see it. */
@Injectable()
export class MessageRenderService {
  constructor(private readonly links: MessageLinksService) {}

  async render(
    agencyId: string,
    reader: UserRow,
    items: readonly ThreadMessage[],
    context: ThreadContext,
  ): Promise<Message[]> {
    const linked = items.map((item) => linkOf(item.message));
    const present = linked.filter((link): link is MessageLink => link !== null);
    const cards = await this.links.cardsFor(agencyId, reader, present);
    return items.map((item, at) => {
      const link = linked[at];
      return messageOf(item, context, link ? cards.get(linkKey(link))! : null);
    });
  }

  async one(
    agencyId: string,
    reader: UserRow,
    item: ThreadMessage,
    context: ThreadContext,
  ): Promise<Message> {
    const [message] = await this.render(agencyId, reader, [item], context);
    return message!;
  }
}
