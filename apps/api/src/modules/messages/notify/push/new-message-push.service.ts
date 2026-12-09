import { Injectable } from "@nestjs/common";
import { messagePreview } from "@cpsdesk/contracts";
import { PushDelivery } from "../../../../core/push/push-delivery";
import { PresenceTracker } from "../../../../core/realtime/presence";
import { counterpartFor } from "../../chats/chat-summary";
import type { ChatRecord } from "../../chats/chats.repository";
import type { Recipient } from "../../live/chat-audience.service";
import type { ThreadMessage } from "../../thread/thread.repository";

/**
 * A new message reaches the browsers of a recipient who isn't in the portal
 * right now; someone with it open gets a toast there instead.
 */
@Injectable()
export class NewMessagePushService {
  constructor(
    private readonly push: PushDelivery,
    private readonly presence: PresenceTracker,
  ) {}

  async send(agencyId: string, record: ChatRecord, item: ThreadMessage, to: Recipient[]) {
    if (!this.push.enabled || !to.length) return;
    const online = await this.presence.onlineAmong(
      agencyId,
      to.map((r) => r.viewer.id),
    );
    const away = new Map(
      to.filter((r) => !online.has(r.viewer.id)).map((r) => [r.viewer.id, r.viewer]),
    );
    await this.push.send(agencyId, [...away.keys()], (userId) => ({
      title: counterpartFor(record.parties, away.get(userId)!).name,
      body: messagePreview(item.message.body),
      url: `/messages?chat=${record.chat.id}`,
      tag: record.chat.id,
    }));
  }
}
