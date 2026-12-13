import { Injectable } from "@nestjs/common";
import type { PushKey, PushSubscriptionInput } from "@cpsdesk/contracts";
import type { UserRow } from "../auth/sessions/sessions.repository";
import { LiveListenerPolicy } from "../realtime/live-listener";
import { PushSender } from "./push-sender";
import { PushSubscriptionsRepository } from "./push-subscriptions.repository";

/** The browsers a person keeps for push: new messages and notifications. */
@Injectable()
export class PushSubscriptionsService {
  constructor(
    private readonly listeners: LiveListenerPolicy,
    private readonly sender: PushSender,
    private readonly subscriptions: PushSubscriptionsRepository,
  ) {}

  async key(agencyId: string, user: UserRow): Promise<PushKey> {
    await this.listeners.assert(agencyId, user);
    return { publicKey: this.sender.publicKey };
  }

  async subscribe(agencyId: string, user: UserRow, input: PushSubscriptionInput): Promise<void> {
    await this.listeners.assert(agencyId, user);
    await this.subscriptions.save(agencyId, user.id, input);
  }

  async unsubscribe(agencyId: string, user: UserRow, endpoint: string): Promise<void> {
    await this.subscriptions.remove(agencyId, user.id, endpoint);
  }
}
