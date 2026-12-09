import { Injectable, Logger } from "@nestjs/common";
import { PushSender } from "./push-sender";
import { PushSubscriptionsRepository } from "./push-subscriptions.repository";

/** What a browser shows: the service worker opens `url` on a click. */
export interface PushMessage {
  title: string;
  body: string;
  url: string;
  tag?: string;
}

/**
 * Pushes to every browser these people subscribed. Each push is best effort,
 * and a browser the push service has dropped is forgotten.
 */
@Injectable()
export class PushDelivery {
  private readonly logger = new Logger(PushDelivery.name);

  constructor(
    private readonly sender: PushSender,
    private readonly subscriptions: PushSubscriptionsRepository,
  ) {}

  get enabled(): boolean {
    return this.sender.publicKey !== null;
  }

  async send(
    agencyId: string,
    userIds: string[],
    messageFor: (userId: string) => PushMessage,
  ): Promise<void> {
    if (!this.enabled || userIds.length === 0) return;
    const targets = await this.subscriptions.of(agencyId, userIds);
    await Promise.all(
      targets.map(async (target) => {
        try {
          if ((await this.sender.send(target, messageFor(target.userId))) === "gone") {
            await this.subscriptions.forget(agencyId, target.endpoint);
          }
        } catch (error) {
          this.logger.warn({ err: error }, "A push notification could not be sent");
        }
      }),
    );
  }
}
