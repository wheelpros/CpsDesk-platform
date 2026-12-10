import { Module } from "@nestjs/common";
import { ReportStaffRepository } from "./access/report-staff.repository";
import { ReportStaffService } from "./access/report-staff.service";
import { ReportViewerService } from "./access/report-viewer";
import { ReportWritesRepository } from "./access/report-writes.repository";
import { WaitingReportsRepository } from "./access/waiting-reports.repository";
import { ReportListsController } from "./lists/report-lists.controller";
import { ReportListsRepository } from "./lists/report-lists.repository";
import { ReportListsService } from "./lists/report-lists.service";
import { ReportReader } from "./open/report-reader";
import { ReportController } from "./open/report.controller";
import { ReportRepository } from "./open/report.repository";
import { NewReportsRepository } from "./plan/new-reports.repository";
import { PlanChecks } from "./plan/plan-checks";
import { PlanController } from "./plan/plan.controller";
import { PlanService } from "./plan/plan.service";
import { UnfinishedRepository } from "./plan/unfinished.repository";
import { WorkController } from "./work/work.controller";
import { WorkService } from "./work/work.service";

@Module({
  // The report's own ":id" routes come last, so no static path is read as an id.
  controllers: [ReportListsController, PlanController, WorkController, ReportController],
  providers: [
    ReportViewerService,
    ReportStaffService,
    ReportStaffRepository,
    WaitingReportsRepository,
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
  ],
})
export class ReportsModule {}
