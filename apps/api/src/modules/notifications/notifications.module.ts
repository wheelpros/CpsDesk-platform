import { Module } from "@nestjs/common";
import { DeliveryRepository } from "./deliver/delivery.repository";
import { NotificationDelivery } from "./deliver/notification-delivery";
import { NotificationsController } from "./inbox/notifications.controller";
import { NotificationsRepository } from "./inbox/notifications.repository";
import { NotificationsService } from "./inbox/notifications.service";
import { UnreadNotificationsSource } from "./inbox/unread-notifications.source";
import { NotificationReaders } from "./notification-readers";
import { PreferencesController } from "./preferences/preferences.controller";
import { PreferencesRepository } from "./preferences/preferences.repository";
import { PreferencesService } from "./preferences/preferences.service";
import { NotificationRecorder } from "./record/notification-recorder";
import { NotificationWritesRepository } from "./record/notification-writes.repository";
import { RetentionRepository } from "./retention/retention.repository";
import { RetentionService } from "./retention/retention.service";

@Module({
  // Preferences before the inbox, so /notifications/preferences isn't read as a notice id.
  controllers: [PreferencesController, NotificationsController],
  providers: [
    NotificationReaders,
    NotificationsRepository,
    NotificationsService,
    UnreadNotificationsSource,
    NotificationRecorder,
    NotificationWritesRepository,
    NotificationDelivery,
    DeliveryRepository,
    PreferencesRepository,
    PreferencesService,
    RetentionRepository,
    RetentionService,
  ],
  exports: [NotificationRecorder, PreferencesService, UnreadNotificationsSource],
})
export class NotificationsModule {}
