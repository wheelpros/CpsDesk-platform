import { Injectable, Logger } from "@nestjs/common";
import { messagePreview } from "@cpsdesk/contracts";
import { PushSender, type PushTarget } from "../../../../core/push/push-sender";
import { PresenceTracker } from "../../../../core/realtime/presence";
import { counterpartFor } from "../../chats/chat-summary";
import type { ChatRecord } from "../../chats/chats.repository";
import type { Recipient } from "../../live/chat-audience.service";
import type { ThreadMessage } from "../../thread/thread.repository";
import { PushSubscriptionsRepository } from "../../../../core/push/push-subscriptions.repository";

/**
 * A new message reaches the browsers of a recipient who isn't in the portal
 * right now; someone with it open gets a toast there instead. Each push is
 * best effort, and a browser the push service has dropped is forgotten.
 */
@Injectable()
export class NewMessagePushService {
  private readonly logger = new Logger(NewMessagePushService.name);

  constructor(
    private readonly sender: PushSender,
    private readonly presence: PresenceTracker,
    private readonly subscriptions: PushSubscriptionsRepository,
  ) {}

  async send(agencyId: string, record: ChatRecord, item: ThreadMessage, to: Recipient[]) {
    if (!this.sender.publicKey || !to.length) return;
    const online = await this.presence.onlineAmong(
      agencyId,
      to.map((r) => r.viewer.id),
    );
    const away = to.filter((r) => !online.has(r.viewer.id));
    const targets = await this.subscriptions.of(
      agencyId,
      away.map((r) => r.viewer.id),
    );
    await Promise.all(
      targets.map((target) => {
        const recipient = away.find((r) => r.viewer.id === target.userId)!;
        const payload = {
          title: counterpartFor(record.parties, recipient.viewer).name,
          body: messagePreview(item.message.body),
          url: `/messages?chat=${record.chat.id}`,
          tag: record.chat.id,
        };
        return this.deliver(agencyId, target, payload);
      }),
    );
  }

  private async deliver(agencyId: string, target: PushTarget, payload: object) {
    try {
      if ((await this.sender.send(target, payload)) === "gone") {
        await this.subscriptions.forget(agencyId, target.endpoint);
      }
    } catch (error) {
      this.logger.warn({ err: error }, "A push notification could not be sent");
    }
  }
}
