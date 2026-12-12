import { Injectable } from "@nestjs/common";
import type { MessageSearchHit } from "@cpsdesk/contracts";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { MessagingViewerService } from "../access/messaging-viewer";
import { counterpartFor } from "../chats/chat-summary";
import { ChatsService } from "../chats/chats.service";
import { MessageSearchRepository } from "./message-search.repository";
import { snippetOf } from "./snippet";

/** Finds words in the messages of the chats on the viewer's list, and nowhere else. */
@Injectable()
export class MessageSearchService {
  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly chats: ChatsService,
    private readonly messages: MessageSearchRepository,
  ) {}

  async search(agencyId: string, user: UserRow, words: string): Promise<MessageSearchHit[]> {
    const viewer = await this.viewers.of(agencyId, user);
    const listed = new Map(
      (await this.chats.listed(agencyId, viewer)).map((record) => [record.chat.id, record]),
    );
    const found = await this.messages.find(agencyId, [...listed.keys()], words);
    return found.map((message) => ({
      chatId: message.chatId,
      counterpart: counterpartFor(listed.get(message.chatId)!.parties, viewer),
      messageId: message.id,
      seq: message.seq,
      senderName: message.senderName,
      snippet: snippetOf(message.body, words),
      at: message.createdAt.toISOString(),
    }));
  }
}
