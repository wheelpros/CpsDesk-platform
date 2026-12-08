import { Module } from "@nestjs/common";
import { InquiryViewerService } from "./inquiry-viewer";
import { InquiriesController } from "./manage/inquiries.controller";
import { InquiriesRepository } from "./manage/inquiries.repository";
import { InquiriesService } from "./manage/inquiries.service";
import { InquiryLifecycleRepository } from "./manage/inquiry-lifecycle.repository";
import { InquiryWritesRepository } from "./manage/inquiry-writes.repository";

/** Consultation forms shared as one public link, and the leads they bring in. */
@Module({
  controllers: [InquiriesController],
  providers: [
    InquiryViewerService,
    InquiriesRepository,
    InquiryWritesRepository,
    InquiryLifecycleRepository,
    InquiriesService,
  ],
})
export class InquiriesModule {}
