import { Injectable } from "@nestjs/common";
import {
  CATEGORIES_FOR,
  NOTIFICATION_KINDS,
  type NotificationCategory,
  type NotificationType,
} from "@cpsdesk/contracts";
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
  constructor(private readonly writes: NotificationWritesRepository) {}

  /** Records the notice for each person it concerns; answers who got it. */
  async notify<T extends NotificationType>(
    agencyId: string,
    event: NotificationEvent<T>,
  ): Promise<string[]> {
    const kind = NOTIFICATION_KINDS[event.type];
    const recipients = new Set(event.recipientIds.filter((id): id is string => Boolean(id)));
    if (event.actorUserId) recipients.delete(event.actorUserId);
    return this.writes.record(agencyId, [...recipients], sidesFor(kind.category), {
      type: event.type,
      category: kind.category,
      targetType: kind.target,
      targetId: event.targetId,
      params: kind.params.parse(event.params) as Record<string, string | number>,
      groupKey: event.groupKey ?? null,
    });
  }

  targetGone(agencyId: string, type: NotificationType, targetId: string): Promise<void> {
    return this.writes.targetGone(agencyId, NOTIFICATION_KINDS[type].target, targetId);
  }
}
