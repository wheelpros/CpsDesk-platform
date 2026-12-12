import { Injectable } from "@nestjs/common";
import {
  MESSAGE_PAGE_SIZE,
  type ChatPage,
  type MarkChat,
  type MessagesPageQuery,
} from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { summaryOf } from "../chats/chat-summary";
import { MessageEventsService } from "../live/message-events.service";
import { PresenceService } from "../live/presence.service";
import { MessageRenderService } from "./message-render.service";
import { ThreadContextService } from "./thread-context.service";
import { ThreadRepository } from "./thread.repository";

/** Reading a chat, a page at a time, and telling the other side how far you've got. */
@Injectable()
export class ThreadService {
  constructor(
    private readonly contexts: ThreadContextService,
    private readonly thread: ThreadRepository,
    private readonly events: MessageEventsService,
    private readonly render: MessageRenderService,
    private readonly presence: PresenceService,
  ) {}

  async page(
    agencyId: string,
    user: UserRow,
    chatId: string,
    query: MessagesPageQuery,
  ): Promise<ChatPage> {
    const { record, context } = await this.contexts.open(agencyId, user, chatId);
    const rows = await this.thread.page(agencyId, record.chat.id, query.before);
    const items = rows.slice(0, MESSAGE_PAGE_SIZE).reverse();
    const hasOlder = rows.length > MESSAGE_PAGE_SIZE;
    return {
      chat: summaryOf(record, context.viewer),
      items: await this.render.render(agencyId, user, items, context),
      before: hasOlder ? items[0]!.message.seq : null,
      theirs: context.theirs,
      presence: context.writable
        ? await this.presence.across(agencyId, record, context.viewer)
        : null,
    };
  }

  async mark(agencyId: string, user: UserRow, chatId: string, input: MarkChat): Promise<void> {
    const { record, context } = await this.contexts.open(agencyId, user, chatId);
    const chat = await this.thread.mark(agencyId, record.chat.id, context.side, input);
    await this.events.marks(agencyId, record, context.side, chat);
  }
}
