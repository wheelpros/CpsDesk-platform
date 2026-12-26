import { ReviewWorkRepository } from "./handover/review-work.repository";
import { ReviewWork } from "./handover/review-work.service";
import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { ReportViewerService } from "./access/report-viewer";
import { ReportWritesRepository } from "./access/report-writes.repository";
import { WaitingReportsRepository } from "./access/waiting-reports.repository";
import { WaitingReportsSource } from "./access/waiting-reports.source";
import { ReportFilesController } from "./files/report-files.controller";
import { ReportFilesRepository } from "./files/report-files.repository";
import { ReportFilesService } from "./files/report-files.service";
import { ReportListsController } from "./lists/report-lists.controller";
import { ReportListsRepository } from "./lists/report-lists.repository";
import { ReportListsService } from "./lists/report-lists.service";
import { ReportOptionsController } from "./options/report-options.controller";
import { ReportOptionsService } from "./options/report-options.service";
import { DueReminderRepository } from "./notify/due-reminder.repository";
import { DueReminderService } from "./notify/due-reminder.service";
import { ReportNotifier } from "./notify/report-notifier";
import { ReportReader } from "./open/report-reader";
import { ReportController } from "./open/report.controller";
import { ReportRepository } from "./open/report.repository";
import { PeopleChecks } from "./people/people-checks";
import { ReportStaffRepository } from "./people/report-staff.repository";
import { ReportStaffService } from "./people/report-staff.service";
import { OwnReportsController } from "./plan/own/own-reports.controller";
import { OwnReportsRepository } from "./plan/own/own-reports.repository";
import { OwnReportsService } from "./plan/own/own-reports.service";
import { UnfinishedRepository } from "./plan/own/unfinished.repository";
import { RequestsController } from "./plan/requests/requests.controller";
import { RequestsRepository } from "./plan/requests/requests.repository";
import { RequestsService } from "./plan/requests/requests.service";
import { WithdrawController } from "./plan/withdraw/withdraw.controller";
import { WithdrawService } from "./plan/withdraw/withdraw.service";
import { ReviewController } from "./review/review.controller";
import { ReviewService } from "./review/review.service";
import { ReportTemplatesController } from "./templates/report-templates.controller";
import { ReportTemplatesRepository } from "./templates/report-templates.repository";
import { ReportTemplatesService } from "./templates/report-templates.service";
import { WorkController } from "./work/work.controller";
import { WorkService } from "./work/work.service";

/** Staff's reports on their own work: asked for or their own, filled in, sent and reviewed. */
@Module({
  imports: [NotificationsModule],
  // The report's own ":id" routes come last, so no static path is read as an id.
  controllers: [
    ReportListsController,
    ReportOptionsController,
    ReportTemplatesController,
    ReportFilesController,
    OwnReportsController,
    RequestsController,
    WithdrawController,
    WorkController,
    ReviewController,
    ReportController,
  ],
  providers: [
    ReviewWork,
    ReviewWorkRepository,
    ReportViewerService,
    PeopleChecks,
    ReportStaffService,
    ReportStaffRepository,
    WaitingReportsRepository,
    WaitingReportsSource,
    ReportWritesRepository,
    ReportListsService,
    ReportOptionsService,
    ReportListsRepository,
    ReportReader,
    ReportRepository,
    OwnReportsService,
    OwnReportsRepository,
    UnfinishedRepository,
    RequestsService,
    RequestsRepository,
    WithdrawService,
    WorkService,
    ReviewService,
    ReportFilesService,
    ReportFilesRepository,
    ReportTemplatesService,
    ReportTemplatesRepository,
    ReportNotifier,
    DueReminderService,
    DueReminderRepository,
  ],
  exports: [
    RequestsService,
    WithdrawService,
    ReportTemplatesService,
    ReviewService,
    OwnReportsService,
    PeopleChecks,
    WorkService,
    ReportListsService,
    ReportReader,
    ReportStaffService,
    WaitingReportsSource,
    ReviewWork,
  ],
})
export class ReportsModule {}
