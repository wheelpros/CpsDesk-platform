import { afterCommit } from "@cpsdesk/db";
import { Injectable } from "@nestjs/common";
import {
  PAGE_SIZE,
  MESSAGE_PAGE_SIZE,
  type ChatPage,
  type MarkChat,
  type MessagesPageQuery,
} from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { notFound } from "../../../core/http/not-found";
import { ChatsService } from "../chats/chats.service";
import type { MessagingViewer } from "../access/messaging-viewer";
import { messageOf, threadContextOf } from "./message-view";
import { counterpartFor, summaryOf } from "../chats/chat-summary";
import { MessageEventsService } from "../live/message-events.service";
import { PresenceService } from "../live/presence.service";
import { MessageRenderService } from "./message-render.service";
import { ThreadContextService } from "./thread-context.service";
import { ThreadRepository } from "./thread.repository";

/** Reading a chat, a page at a time, and telling the other side how far you've got. */
@Injectable()
export class ThreadService {
  constructor(
    private readonly chats: ChatsService,
    private readonly contexts: ThreadContextService,
    private readonly thread: ThreadRepository,
    private readonly events: MessageEventsService,
    private readonly render: MessageRenderService,
    private readonly presence: PresenceService,
  ) {}

  /** Reading for a connected app never creates chats, loads linked records or advances read marks. */
  async history(
    agencyId: string,
    viewer: MessagingViewer,
    kind: "client" | "staff",
    id: string,
    before?: number,
    memberId?: string | null,
  ) {
    const record = await this.chats.visible(agencyId, viewer, id);
    if (record.chat.kind !== kind) throw notFound();
    const clientChat = kind === "client" && viewer.kind === "staff";
    if (clientChat && memberId !== record.chat.clientUserId) throw notFound();
    const context = threadContextOf(record, viewer);
    const rows = await this.thread.page(agencyId, id, before, PAGE_SIZE);
    const items = rows
      .slice(0, PAGE_SIZE)
      .reverse()
      .map((row) => messageOf(row, context, null));
    return {
      ...(clientChat ? { counterpart: counterpartFor(record.parties, viewer) } : {}),
      items,
      before: rows.length > PAGE_SIZE ? items[0]!.seq : null,
    };
  }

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
    await afterCommit(() => this.events.marks(agencyId, record, context.side, chat));
  }
}
