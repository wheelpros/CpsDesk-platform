import { Injectable } from "@nestjs/common";
import type { ChatSummary, MuteChat } from "@cpsdesk/contracts";
import type { UserRow } from "../../../../core/auth/sessions/sessions.repository";
import { MessagingViewerService } from "../../access/messaging-viewer";
import { summaryOf } from "../../chats/chat-summary";
import { ChatsService } from "../../chats/chats.service";
import { ChatMutesRepository } from "./chat-mutes.repository";
import { muteUntil } from "./mute-until";

/** Each person mutes a chat for themselves: no toast, push, email or badge count from it. */
@Injectable()
export class MuteService {
  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly chats: ChatsService,
    private readonly mutes: ChatMutesRepository,
  ) {}

  async mute(
    agencyId: string,
    user: UserRow,
    chatId: string,
    input: MuteChat,
  ): Promise<ChatSummary> {
    const viewer = await this.viewers.of(agencyId, user);
    await this.chats.visible(agencyId, viewer, chatId);
    await this.mutes.set(agencyId, { chatId, userId: viewer.id }, muteUntil(input.duration));
    return summaryOf(await this.chats.visible(agencyId, viewer, chatId), viewer);
  }
}
