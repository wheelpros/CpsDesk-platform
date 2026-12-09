import type { NotificationParams, NotificationType } from "@cpsdesk/contracts";

/**
 * Something that happened, for the people it concerns. The actor never gets
 * their own notice. A group key merges repeats on one target while unread,
 * such as several answers to one form.
 */
export interface NotificationEvent<T extends NotificationType = NotificationType> {
  type: T;
  targetId: string;
  params: NotificationParams<T>;
  recipientIds: readonly (string | null | undefined)[];
  actorUserId?: string | null;
  groupKey?: string;
}

/** One recorded notice and its reader. */
export interface RecordedNotice {
  id: string;
  userId: string;
}
