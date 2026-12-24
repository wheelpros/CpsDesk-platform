import { Injectable, Logger } from "@nestjs/common";
import {
  NOTIFICATION_KINDS,
  type NotificationsEvent,
  type NotificationType,
} from "@cpsdesk/contracts";
import { agencyNameIn } from "../../../core/auth/account-tokens/agency-name";
import { PushDelivery } from "../../../core/push/push-delivery";
import { LiveBus } from "../../../core/realtime/live-bus";
import { PresenceTracker } from "../../../core/realtime/presence";
import { PreferencesService } from "../preferences/preferences.service";
import { DeliveryRepository } from "./delivery.repository";
import { notificationSentence } from "./notification-copy";
import type { RecordedNotice } from "../record/notification-event";

/**
 * After a notice is recorded: every open portal tab of its readers updates
 * its badge (and plays the sound), and readers who are away get a push if
 * they want this category that way. Email stays with each module.
 */
@Injectable()
export class NotificationDelivery {
  private readonly logger = new Logger(NotificationDelivery.name);

  constructor(
    private readonly bus: LiveBus,
    private readonly presence: PresenceTracker,
    private readonly push: PushDelivery,
    private readonly preferences: PreferencesService,
    private readonly people: DeliveryRepository,
  ) {}

  /** Best effort: the notice is already recorded, so a failure here only loses the alert. */
  deliverInBackground(
    agencyId: string,
    notices: RecordedNotice[],
    type: NotificationType,
    params: Record<string, string | number>,
  ) {
    if (notices.length === 0) return;
    this.deliver(agencyId, notices, type, params).catch((error: unknown) =>
      this.logger.warn({ err: error, type }, "A notification could not be delivered"),
    );
  }

  /** As above, for notices that changed: the lists reload without a sound or a push. */
  refreshInBackground(agencyId: string, userIds: string[]) {
    if (userIds.length === 0) return;
    this.changed(agencyId, userIds, false).catch((error: unknown) =>
      this.logger.warn({ err: error }, "Open tabs could not be refreshed"),
    );
  }

  /** Tells each person's open tabs their new unread count. */
  async changed(agencyId: string, userIds: string[], arrived: boolean): Promise<void> {
    const counts = await this.people.unreadCounts(agencyId, userIds);
    await Promise.all(
      [...counts].map(([userId, unread]) => {
        const event: NotificationsEvent = { type: "notifications.changed", unread, arrived };
        return this.bus.publish(agencyId, [userId], event);
      }),
    );
  }

  private async deliver(
    agencyId: string,
    notices: RecordedNotice[],
    type: NotificationType,
    params: Record<string, string | number>,
  ): Promise<void> {
    const userIds = notices.map((notice) => notice.userId);
    await this.changed(agencyId, userIds, true);
    await this.pushToAway(agencyId, notices, type, params);
  }

  private async pushToAway(
    agencyId: string,
    notices: RecordedNotice[],
    type: NotificationType,
    params: Record<string, string | number>,
  ): Promise<void> {
    if (!this.push.enabled) return;
    const category = NOTIFICATION_KINDS[type].category;
    const userIds = notices.map((notice) => notice.userId);
    const online = await this.presence.onlineAmong(agencyId, userIds);
    const away = userIds.filter((id) => !online.has(id));
    const wanting = await this.preferences.wanting(agencyId, away, category, "push");
    const agency = wanting.length > 0 ? await this.people.agency(agencyId) : null;
    if (!agency) return;
    const locales = await this.people.locales(agencyId, wanting);
    const noticeOf = new Map(notices.map((notice) => [notice.userId, notice.id]));
    await this.push.send(agencyId, wanting, (userId) => {
      const locale = locales.get(userId) ?? agency.defaultLocale;
      return {
        title: agencyNameIn(agency, locale),
        body: notificationSentence(type, params, locale),
        url: `/notifications?open=${noticeOf.get(userId)}`,
        tag: noticeOf.get(userId),
      };
    });
  }
}
