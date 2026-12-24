import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { AnnouncementsController } from "./announcements.controller";
import { AnnouncementsRepository } from "./announcements.repository";
import { AnnouncementsService } from "./announcements.service";
import { AnnouncementAudienceRepository } from "./audience/announcement-audience.repository";
import { RecipientChanges } from "./audience/recipient-changes";
import { AnnouncementNotifier } from "./notify/announcement-notifier";
import { SentAnnouncementsController } from "./sent/sent-announcements.controller";
import { SentAnnouncementsRepository } from "./sent/sent-announcements.repository";
import { SentAnnouncementsService } from "./sent/sent-announcements.service";

/** Announcements written by hand, delivered as notifications. */
@Module({
  imports: [NotificationsModule],
  exports: [AnnouncementsService, SentAnnouncementsService],
  // Sent before the rest, so /announcements/sent isn't read as an announcement's id.
  controllers: [SentAnnouncementsController, AnnouncementsController],
  providers: [
    AnnouncementsRepository,
    AnnouncementsService,
    AnnouncementAudienceRepository,
    RecipientChanges,
    AnnouncementNotifier,
    SentAnnouncementsRepository,
    SentAnnouncementsService,
  ],
})
export class AnnouncementsModule {}
