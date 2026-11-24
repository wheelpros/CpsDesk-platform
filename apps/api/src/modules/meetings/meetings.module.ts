import { Module } from "@nestjs/common";
import { ClientsModule } from "../clients/clients.module";
import { MeetingViewerService } from "./meeting-viewer";
import { MeetingsController } from "./meetings.controller";
import { MeetingsRepository } from "./meetings.repository";
import { MeetingsService } from "./meetings.service";
import { MeetingNotifier } from "./notify/meeting-notifier";
import { MeetingRecipientsRepository } from "./notify/meeting-recipients.repository";

/** Calendar and meetings: staff appointments, client requests and booking links. */
@Module({
  imports: [ClientsModule],
  controllers: [MeetingsController],
  providers: [
    MeetingViewerService,
    MeetingsRepository,
    MeetingsService,
    MeetingNotifier,
    MeetingRecipientsRepository,
  ],
})
export class MeetingsModule {}
