import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { AnnouncementsController } from "./announcements.controller";
import { AnnouncementsRepository } from "./announcements.repository";
import { AnnouncementsService } from "./announcements.service";
import { AnnouncementNotifier } from "./notify/announcement-notifier";

/** Announcements written by hand, delivered as notifications. */
@Module({
  imports: [NotificationsModule],
  exports: [AnnouncementsService],
  controllers: [AnnouncementsController],
  providers: [AnnouncementsRepository, AnnouncementsService, AnnouncementNotifier],
})
export class AnnouncementsModule {}
