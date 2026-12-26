import { Module } from "@nestjs/common";
import { ScheduleService } from "./schedule/schedule.service";
import { ScheduleRepository } from "./schedule/schedule.repository";
import { ClientsModule } from "../clients/clients.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { AvailabilityController } from "./availability/availability.controller";
import { AvailabilityRepository } from "./availability/availability.repository";
import { AvailabilityService } from "./availability/availability.service";
import { OpenTimesService } from "./availability/open-times.service";
import { BookingRequestsController } from "./booking/booking-requests.controller";
import { BookingRequestsRepository } from "./booking/booking-requests.repository";
import { BookingRequestsService } from "./booking/booking-requests.service";
import { PublicBookingController } from "./booking/public-booking.controller";
import { PublicBookingService } from "./booking/public-booking.service";
import { ClientProfileMeetingsController } from "./profile/client-profile-meetings.controller";
import { ClientHostsService } from "./client/client-hosts.service";
import { ClientOpenTimesService } from "./client/client-open-times.service";
import { ClientMeetingsController } from "./client/client-meetings.controller";
import { ClientMeetingsService } from "./client/client-meetings.service";
import { MeetingViewerService } from "./view/meeting-viewer";
import { MeetingsController } from "./staff/meetings.controller";
import { MeetingsRepository } from "./meetings.repository";
import { MeetingWritesRepository } from "./meeting-writes.repository";
import { MeetingAttendeesService } from "./staff/meeting-attendees.service";
import { MeetingTimeService } from "./staff/meeting-time.service";
import { MeetingsService } from "./staff/meetings.service";
import { MeetingNotifier } from "./notify/meeting-notifier";
import { MeetingRecipientsRepository } from "./notify/meeting-recipients.repository";
import { MeetingWorkRepository } from "./handover/meeting-work.repository";
import { MeetingWork } from "./handover/meeting-work.service";

/** Calendar and meetings: staff appointments, client requests and booking links. */
@Module({
  imports: [ClientsModule, NotificationsModule],
  exports: [
    ClientMeetingsService,
    PublicBookingService,
    ClientOpenTimesService,
    MeetingNotifier,
    ScheduleService,
    MeetingsService,
    MeetingAttendeesService,
    MeetingTimeService,
    AvailabilityService,
    BookingRequestsService,
    MeetingWork,
  ],
  // Fixed paths before /meetings/:id.
  controllers: [
    AvailabilityController,
    BookingRequestsController,
    MeetingsController,
    ClientMeetingsController,
    PublicBookingController,
    ClientProfileMeetingsController,
  ],
  providers: [
    MeetingWork,
    MeetingWorkRepository,
    ScheduleService,
    ScheduleRepository,
    MeetingViewerService,
    MeetingsRepository,
    MeetingWritesRepository,
    MeetingsService,
    MeetingAttendeesService,
    MeetingTimeService,
    MeetingNotifier,
    MeetingRecipientsRepository,
    ClientHostsService,
    ClientOpenTimesService,
    AvailabilityRepository,
    AvailabilityService,
    OpenTimesService,
    ClientMeetingsService,
    BookingRequestsRepository,
    BookingRequestsService,
    PublicBookingService,
  ],
})
export class MeetingsModule {}
