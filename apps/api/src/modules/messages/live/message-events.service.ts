import { Injectable, Logger } from "@nestjs/common";
import type { ChatEvent } from "@cpsdesk/contracts";
import { LiveBus } from "../../../core/realtime/live-bus";
import { otherSide, type ChatSide } from "../access/chat-rules";
import { marksOf } from "../chats/chat-marks";
import type { ChatRecord, ChatRow } from "../chats/chats.repository";
import { messageOf, threadContextOf } from "../thread/message-view";
import type { ThreadMessage } from "../thread/thread.repository";
import { ChatAudienceService } from "./chat-audience.service";

/**
 * Tells each side of a chat what changed, as that side sees it. Live events
 * are best effort: the change is already saved, and a page that missed one
 * catches up when it next loads the chat, so a failure is logged, not thrown.
 */
@Injectable()
export class MessageEventsService {
  private readonly logger = new Logger(MessageEventsService.name);

  constructor(
    private readonly audience: ChatAudienceService,
    private readonly bus: LiveBus,
  ) {}

  message(
    agencyId: string,
    record: ChatRecord,
    item: ThreadMessage,
    type: "message.created" | "message.changed",
  ): Promise<void> {
    return this.safely(async () => {
      const recipients = await this.audience.of(agencyId, record);
      await Promise.all(
        recipients.map(({ viewer }) => {
          const message = messageOf(item, threadContextOf(record, viewer));
          return this.bus.publish(agencyId, [viewer.id], { type, message } satisfies ChatEvent);
        }),
      );
    });
  }

  /** The marker's side moved its marks; the other side's ticks follow. */
  marks(agencyId: string, record: ChatRecord, side: ChatSide, chat: ChatRow): Promise<void> {
    const event: ChatEvent = { type: "chat.marks", chatId: chat.id, ...marksOf(chat, side) };
    return this.safely(() => this.toSide(agencyId, record, otherSide(side), event));
  }

  typing(agencyId: string, record: ChatRecord, side: ChatSide, name: string): Promise<void> {
    const event: ChatEvent = { type: "chat.typing", chatId: record.chat.id, name };
    return this.safely(() => this.toSide(agencyId, record, otherSide(side), event));
  }

  private async toSide(agencyId: string, record: ChatRecord, side: ChatSide, event: ChatEvent) {
    const recipients = await this.audience.of(agencyId, record);
    const ids = recipients.filter((r) => r.side === side).map((r) => r.viewer.id);
    await this.bus.publish(agencyId, ids, event);
  }

  private async safely(publish: () => Promise<void>): Promise<void> {
    try {
      await publish();
    } catch (error) {
      this.logger.warn({ err: error }, "A live message event could not be sent");
    }
  }
}
