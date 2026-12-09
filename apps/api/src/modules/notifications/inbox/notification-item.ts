import type { NotificationItem, NotificationTarget, NotificationType } from "@cpsdesk/contracts";
import type { NotificationRow } from "./notifications.repository";

export const toNotificationItem = (row: NotificationRow): NotificationItem => ({
  id: row.id,
  type: row.type as NotificationType,
  category: row.category,
  target: { type: row.targetType as NotificationTarget, id: row.targetId },
  params: row.params,
  count: row.groupCount,
  read: row.readAt !== null,
  gone: row.targetGoneAt !== null,
  createdAt: row.createdAt.toISOString(),
});
