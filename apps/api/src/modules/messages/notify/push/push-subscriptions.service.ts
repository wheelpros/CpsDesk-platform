import { Injectable } from "@nestjs/common";
import type { PushKey, PushSubscriptionInput } from "@cpsdesk/contracts";
import type { UserRow } from "../../../../core/auth/sessions.repository";
import { PushSender } from "../../../../core/push/push-sender";
import { MessagingViewerService } from "../../access/messaging-viewer";
import { PushSubscriptionsRepository } from "./push-subscriptions.repository";

/** Only people who use Messages keep browsers for its push notifications. */
@Injectable()
export class PushSubscriptionsService {
  constructor(
    private readonly viewers: MessagingViewerService,
    private readonly sender: PushSender,
    private readonly subscriptions: PushSubscriptionsRepository,
  ) {}

  async key(agencyId: string, user: UserRow): Promise<PushKey> {
    await this.viewers.of(agencyId, user);
    return { publicKey: this.sender.publicKey };
  }

  async subscribe(agencyId: string, user: UserRow, input: PushSubscriptionInput): Promise<void> {
    const viewer = await this.viewers.of(agencyId, user);
    await this.subscriptions.save(agencyId, viewer.id, input);
  }

  async unsubscribe(agencyId: string, user: UserRow, endpoint: string): Promise<void> {
    await this.subscriptions.remove(agencyId, user.id, endpoint);
  }
}
