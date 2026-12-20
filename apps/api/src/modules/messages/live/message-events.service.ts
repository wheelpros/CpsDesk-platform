import { Injectable, Logger } from "@nestjs/common";
import type { ChatEvent, Message } from "@cpsdesk/contracts";
import { LiveBus } from "../../../core/realtime/live-bus";
import { otherSide, type ChatSide } from "../access/chat-rules";
import { marksOf } from "../chats/chat-marks";
import type { ChatRecord, ChatRow } from "../chats/chats.repository";
import { ChatPartiesRepository } from "../access/chat-parties.repository";
import type { MessagingViewer } from "../access/messaging-viewer";
import { MessageRenderService } from "../thread/message-render.service";
import { linkOf, messageOf, threadContextOf } from "../thread/message-view";
import type { ThreadMessage } from "../thread/thread.repository";
import { ChatMutesRepository } from "../notify/mute/chat-mutes.repository";
import { NewMessageNotifier } from "../notify/new-message-notifier.service";
import { ChatAudienceService, type Recipient } from "./chat-audience.service";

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
    private readonly parties: ChatPartiesRepository,
    private readonly render: MessageRenderService,
    private readonly mutes: ChatMutesRepository,
    private readonly notifier: NewMessageNotifier,
  ) {}

  /** A new message: live to both sides, then notifications for a recipient who hasn't muted it. */
  created(agencyId: string, record: ChatRecord, item: ThreadMessage): Promise<void> {
    return this.safely(async () => {
      const recipients = await this.audience.of(agencyId, record);
      const muted = await this.mutes.mutedIn(agencyId, record.chat.id);
      await this.toEach(agencyId, record, item, recipients, (message, viewer) => ({
        type: "message.created",
        message,
        muted: muted.has(viewer.id),
      }));
      const notified = recipients.filter(
        ({ viewer }) => viewer.id !== item.message.senderUserId && !muted.has(viewer.id),
      );
      await this.notifier.notify(agencyId, record.chat.id, item.message.senderName, notified);
    });
  }

  changed(agencyId: string, record: ChatRecord, item: ThreadMessage): Promise<void> {
    return this.safely(async () => {
      const recipients = await this.audience.of(agencyId, record);
      await this.toEach(agencyId, record, item, recipients, (message) => ({
        type: "message.changed",
        message,
      }));
    });
  }

  private async toEach(
    agencyId: string,
    record: ChatRecord,
    item: ThreadMessage,
    recipients: Recipient[],
    eventOf: (message: Message, viewer: MessagingViewer) => ChatEvent,
  ) {
    await Promise.all(
      recipients.map(async ({ viewer }) => {
        const message = await this.messageFor(agencyId, record, item, viewer);
        await this.bus.publish(agencyId, [viewer.id], eventOf(message, viewer));
      }),
    );
  }

  /** A linked item's title depends on who reads it, so only then is the reader looked up. */
  private async messageFor(
    agencyId: string,
    record: ChatRecord,
    item: ThreadMessage,
    viewer: MessagingViewer,
  ) {
    const context = threadContextOf(record, viewer);
    const reader = linkOf(item.message) ? await this.parties.user(agencyId, viewer.id) : null;
    if (!reader) return messageOf(item, context, null);
    return this.render.one(agencyId, reader, item, context);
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
