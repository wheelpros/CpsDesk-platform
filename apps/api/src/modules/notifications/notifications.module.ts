import { Module } from "@nestjs/common";
import { NotificationsController } from "./inbox/notifications.controller";
import { NotificationsRepository } from "./inbox/notifications.repository";
import { NotificationsService } from "./inbox/notifications.service";
import { UnreadNotificationsSource } from "./inbox/unread-notifications.source";
import { NotificationRecorder } from "./record/notification-recorder";
import { NotificationWritesRepository } from "./record/notification-writes.repository";

@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsRepository,
    NotificationsService,
    UnreadNotificationsSource,
    NotificationRecorder,
    NotificationWritesRepository,
  ],
  exports: [NotificationRecorder, UnreadNotificationsSource],
})
export class NotificationsModule {}
