import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions/sessions.repository";
import { MessagingViewerService } from "../access/messaging-viewer";
import { ChatsService } from "../chats/chats.service";
import type { ChatRecord } from "../chats/chats.repository";
import { threadContextOf, type ThreadContext } from "./message-view";

/** The chat a request is about, checked against the viewer, with how it stands for them. */
@Injectable()
export class ThreadContextService {
  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly chats: ChatsService,
  ) {}

  async open(
    agencyId: string,
    user: UserRow,
    chatId: string,
  ): Promise<{ record: ChatRecord; context: ThreadContext }> {
    const viewer = await this.viewers.of(agencyId, user);
    const record = await this.chats.visible(agencyId, viewer, chatId);
    return { record, context: threadContextOf(record, viewer) };
  }
}
