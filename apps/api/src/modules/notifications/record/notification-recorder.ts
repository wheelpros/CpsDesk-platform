import { afterCommit } from "@cpsdesk/db";
import { Injectable } from "@nestjs/common";
import {
  CATEGORIES_FOR,
  NOTIFICATION_KINDS,
  type NotificationCategory,
  type NotificationType,
} from "@cpsdesk/contracts";
import { NotificationDelivery } from "../deliver/notification-delivery";
import type { NotificationEvent } from "./notification-event";
import { NotificationWritesRepository } from "./notification-writes.repository";

const SIDES = ["staff", "client"] as const;

const sidesFor = (category: NotificationCategory) =>
  SIDES.filter((side) => CATEGORIES_FOR[side].includes(category));

/**
 * The one way modules notify people. Modules call it once their change has
 * committed, as they already did for email, so a failed change never
 * notifies anyone.
 */
@Injectable()
export class NotificationRecorder {
  constructor(
    private readonly writes: NotificationWritesRepository,
    private readonly delivery: NotificationDelivery,
  ) {}

  /**
   * Records the notice for each person it concerns and alerts them in the
   * background; answers who got it.
   */
  async notify<T extends NotificationType>(
    agencyId: string,
    event: NotificationEvent<T>,
  ): Promise<string[]> {
    const kind = NOTIFICATION_KINDS[event.type];
    const recipients = new Set(event.recipientIds.filter((id): id is string => Boolean(id)));
    if (event.actorUserId) recipients.delete(event.actorUserId);
    const params = kind.params.parse(event.params) as Record<string, string | number>;
    const notices = await this.writes.record(agencyId, [...recipients], sidesFor(kind.category), {
      type: event.type,
      category: kind.category,
      targetType: kind.target,
      targetId: event.targetId,
      params,
      groupKey: event.groupKey ?? null,
    });
    await afterCommit(async () =>
      this.delivery.deliverInBackground(agencyId, notices, event.type, params),
    );
    return notices.map((notice) => notice.userId);
  }

  /** Notices these people have were changed or taken away: their open tabs catch up, silently. */
  refreshInBackground(agencyId: string, userIds: string[]): void {
    this.delivery.refreshInBackground(agencyId, userIds);
  }

  targetGone(agencyId: string, type: NotificationType, targetId: string): Promise<void> {
    return this.writes.targetGone(agencyId, NOTIFICATION_KINDS[type].target, targetId);
  }
}
