import { Injectable } from "@nestjs/common";
import type { ClientChatPreview } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { isUuid, notFound } from "../../../core/http/not-found";
import { MessagingViewerService } from "../access/messaging-viewer";
import { ChatContactsService } from "../chats/chat-contacts.service";
import { summaryOf } from "../chats/chat-summary";
import { ChatsRepository } from "../chats/chats.repository";
import { threadContextOf } from "../thread/message-view";
import { MessageRenderService } from "../thread/message-render.service";
import { ThreadRepository } from "../thread/thread.repository";

/** How many of the latest messages a client's profile shows. */
export const CLIENT_CHAT_RECENT = 3;

/**
 * The viewer's own chat with a client, for that client's profile: only the
 * Director and the client's account manager have one. Reading it marks nothing.
 */
@Injectable()
export class ClientChatService {
  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly contacts: ChatContactsService,
    private readonly chats: ChatsRepository,
    private readonly thread: ThreadRepository,
    private readonly render: MessageRenderService,
  ) {}

  async preview(
    agencyId: string,
    user: UserRow,
    clientId: string,
    memberId: string,
  ): Promise<ClientChatPreview> {
    const viewer = await this.viewers.of(agencyId, user);
    const key =
      viewer.kind === "staff" &&
      isUuid(clientId) &&
      typeof memberId === "string" &&
      isUuid(memberId)
        ? await this.contacts.keyFor(agencyId, viewer, { kind: "client", clientId, memberId })
        : null;
    if (!key) throw notFound();
    const record = await this.chats.byKey(agencyId, viewer.id, key);
    if (!record || record.chat.lastSeq === 0) return { chat: null, recent: [] };

    const rows = await this.thread.page(agencyId, record.chat.id, undefined, CLIENT_CHAT_RECENT);
    const latest = rows.slice(0, CLIENT_CHAT_RECENT).reverse();
    const context = threadContextOf(record, viewer);
    return {
      chat: summaryOf(record, viewer),
      recent: await this.render.render(agencyId, user, latest, context),
    };
  }
}
