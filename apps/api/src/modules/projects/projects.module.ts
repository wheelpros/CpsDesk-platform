import { Module } from "@nestjs/common";
import { ProjectBriefRepository } from "./briefs/project-brief.repository";
import { ProjectBriefService } from "./briefs/project-brief.service";
import { FilesController, ProjectFilesController } from "./files/project-files.controller";
import { ProjectFilesRepository } from "./files/project-files.repository";
import { ProjectFilesService } from "./files/project-files.service";
import { PhasesController } from "./phases/phases.controller";
import { PhasesRepository } from "./phases/phases.repository";
import { PhasesService } from "./phases/phases.service";
import { PhaseTeamService } from "./phases/phase-team.service";
import { ClientScheduleController } from "./schedule/client-schedule.controller";
import { ClientScheduleRepository } from "./schedule/client-schedule.repository";
import { ClientScheduleService } from "./schedule/client-schedule.service";
import { ProjectWorkRepository } from "./handover/project-work.repository";
import { ProjectWork } from "./handover/project-work.service";
import { ProjectChoicesService } from "./project-choices.service";
import { ProjectPeopleRepository } from "./project-people.repository";
import { ProjectViewerService } from "./project-viewer";
import { ProjectsController } from "./projects.controller";
import { ProjectsRepository } from "./projects.repository";
import { ProjectsService } from "./projects.service";
import { ProjectWritesRepository } from "./project-writes.repository";
import { PhaseWritesRepository } from "./phases/phase-writes.repository";
import { PhaseGoingLiveRepository } from "./phases/going-live/phase-going-live.repository";
import { PhaseGoingLiveService } from "./phases/going-live/phase-going-live.service";
import { OwnAssignmentController } from "./phases/own-part/own-assignment.controller";
import { OwnAssignmentRepository } from "./phases/own-part/own-assignment.repository";
import { OwnAssignmentService } from "./phases/own-part/own-assignment.service";
import { OwnPhaseEstimateRepository } from "./phases/own-part/own-estimate.repository";
import { PhaseApprovalController } from "./phases/approval/phase-approval.controller";
import { PhaseApprovalRepository } from "./phases/approval/phase-approval.repository";
import { PhaseApprovalService } from "./phases/approval/phase-approval.service";
import { ClientsModule } from "../clients/clients.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { PhaseNoticeRepository } from "./notify/phase-notice.repository";
import { ProjectNotifier } from "./notify/project-notifier";
import { PhaseApprovalNotifier } from "./notify/phase-approval-notifier";

@Module({
  imports: [ClientsModule, NotificationsModule],
  controllers: [
    ProjectsController,
    PhasesController,
    OwnAssignmentController,
    PhaseApprovalController,
    ProjectFilesController,
    FilesController,
    ClientScheduleController,
  ],
  exports: [
    ProjectsService,
    PhasesService,
    OwnAssignmentService,
    PhaseApprovalService,
    ProjectBriefService,
    ProjectWork,
  ],
  providers: [
    ProjectWork,
    ProjectWorkRepository,
    ProjectNotifier,
    PhaseNoticeRepository,
    PhaseApprovalNotifier,
    ProjectViewerService,
    ProjectsService,
    ProjectChoicesService,
    ProjectsRepository,
    ProjectBriefService,
    ProjectBriefRepository,
    ProjectWritesRepository,
    ProjectPeopleRepository,
    PhasesService,
    PhaseTeamService,
    PhasesRepository,
    PhaseWritesRepository,
    PhaseGoingLiveService,
    PhaseGoingLiveRepository,
    OwnAssignmentService,
    OwnAssignmentRepository,
    OwnPhaseEstimateRepository,
    PhaseApprovalService,
    PhaseApprovalRepository,
    ProjectFilesService,
    ProjectFilesRepository,
    ClientScheduleService,
    ClientScheduleRepository,
  ],
})
export class ProjectsModule {}
