import { Injectable } from "@nestjs/common";
import type { UserRow } from "../../../core/auth/sessions.repository";
import { canWrite, otherSide, sideOf } from "../access/chat-rules";
import { MessagingViewerService } from "../access/messaging-viewer";
import { marksOf } from "../chats/chat-marks";
import { ChatsService } from "../chats/chats.service";
import type { ChatRecord } from "../chats/chats.repository";
import type { ThreadContext } from "./message-view";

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
    const side = sideOf(record.parties, viewer)!;
    return {
      record,
      context: {
        chat: record.chat,
        viewer,
        side,
        theirs: marksOf(record.chat, otherSide(side)),
        writable: canWrite(record.parties, viewer),
        now: new Date(),
      },
    };
  }
}
