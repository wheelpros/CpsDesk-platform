import { Module } from "@nestjs/common";
import { InquiryViewerService } from "./inquiry-viewer";
import { InquiriesController } from "./manage/inquiries.controller";
import { InquiriesRepository } from "./manage/inquiries.repository";
import { InquiriesService } from "./manage/inquiries.service";
import { InquiryLifecycleRepository } from "./manage/inquiry-lifecycle.repository";
import { InquiryWritesRepository } from "./manage/inquiry-writes.repository";
import { PublicInquiryController } from "./public/public-inquiry.controller";
import { PublicInquiryRepository } from "./public/public-inquiry.repository";
import { PublicInquiryService } from "./public/public-inquiry.service";

/** Consultation forms shared as one public link, and the leads they bring in. */
@Module({
  controllers: [InquiriesController, PublicInquiryController],
  providers: [
    InquiryViewerService,
    InquiriesRepository,
    InquiryWritesRepository,
    InquiryLifecycleRepository,
    InquiriesService,
    PublicInquiryRepository,
    PublicInquiryService,
  ],
})
export class InquiriesModule {}
