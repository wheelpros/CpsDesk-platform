import { Injectable } from "@nestjs/common";
import { NotificationRecorder } from "../../notifications/record/notification-recorder";
import type { HandedApproval } from "./approval-handover.repository";

export interface PersonRemoved {
  ownerId: string | null;
  handed: HandedApproval[];
}

/** Tells a client's owner which approvals came to them when someone left the team. */
@Injectable()
export class ApprovalHandoverNotifier {
  constructor(private readonly notifications: NotificationRecorder) {}

  async handedOver(agencyId: string, { ownerId, handed }: PersonRemoved): Promise<void> {
    for (const { type, id, title } of handed) {
      await this.notifications.notify(agencyId, {
        type,
        targetId: id,
        params: { title },
        recipientIds: [ownerId],
      });
    }
  }
}
