import { Module } from "@nestjs/common";
import { ClientsModule } from "../clients/clients.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { InquiryViewerService } from "./inquiry-viewer";
import { LeadDetailRepository } from "./leads/lead-detail.repository";
import { LeadExportRepository } from "./leads/lead-export.repository";
import { LeadWritesRepository } from "./leads/lead-writes.repository";
import { LeadsController } from "./leads/leads.controller";
import { LeadsRepository } from "./leads/leads.repository";
import { LeadsService } from "./leads/leads.service";
import { NewLeadsSource } from "./leads/new-leads.source";
import { InquiriesController } from "./manage/inquiries.controller";
import { InquiriesRepository } from "./manage/inquiries.repository";
import { InquiriesService } from "./manage/inquiries.service";
import { InquiryLifecycleRepository } from "./manage/inquiry-lifecycle.repository";
import { InquiryWritesRepository } from "./manage/inquiry-writes.repository";
import { LeadNotifier } from "./notify/lead-notifier";
import { LeadRecipientRepository } from "./notify/lead-recipient.repository";
import { PublicInquiryController } from "./public/public-inquiry.controller";
import { PublicInquiryRepository } from "./public/public-inquiry.repository";
import { PublicInquiryService } from "./public/public-inquiry.service";

/** Consultation forms shared as one public link, and the leads they bring in. */
@Module({
  imports: [ClientsModule, NotificationsModule],
  // Leads first, so /inquiries/leads never reads as an inquiry id.
  controllers: [LeadsController, InquiriesController, PublicInquiryController],
  providers: [
    InquiryViewerService,
    InquiriesRepository,
    InquiryWritesRepository,
    InquiryLifecycleRepository,
    InquiriesService,
    LeadsRepository,
    LeadDetailRepository,
    LeadWritesRepository,
    LeadExportRepository,
    LeadsService,
    NewLeadsSource,
    LeadRecipientRepository,
    LeadNotifier,
    PublicInquiryRepository,
    PublicInquiryService,
  ],
  exports: [PublicInquiryService, InquiriesService, LeadsService, NewLeadsSource],
})
export class InquiriesModule {}
