import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { ReportStaffRepository } from "./people/report-staff.repository";
import { ReportStaffService } from "./people/report-staff.service";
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
import { DueReminderRepository } from "./notify/due-reminder.repository";
import { DueReminderService } from "./notify/due-reminder.service";
import { ReportNotifier } from "./notify/report-notifier";
import { ReportReader } from "./open/report-reader";
import { ReportController } from "./open/report.controller";
import { ReportRepository } from "./open/report.repository";
import { NewReportsRepository } from "./plan/new-reports.repository";
import { PlanChecks } from "./plan/plan-checks";
import { PlanController } from "./plan/plan.controller";
import { PlanService } from "./plan/plan.service";
import { UnfinishedRepository } from "./plan/unfinished.repository";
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
    ReportTemplatesController,
    ReportFilesController,
    PlanController,
    WorkController,
    ReviewController,
    ReportController,
  ],
  providers: [
    ReportViewerService,
    ReportStaffService,
    ReportStaffRepository,
    WaitingReportsRepository,
    WaitingReportsSource,
    ReportWritesRepository,
    ReportListsService,
    ReportListsRepository,
    ReportReader,
    ReportRepository,
    PlanService,
    PlanChecks,
    NewReportsRepository,
    UnfinishedRepository,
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
  exports: [WaitingReportsSource],
})
export class ReportsModule {}
