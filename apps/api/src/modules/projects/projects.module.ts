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
import { ProjectChoicesService } from "./project-choices.service";
import { ProjectPeopleRepository } from "./project-people.repository";
import { ProjectViewerService } from "./project-viewer";
import { ProjectsController } from "./projects.controller";
import { ProjectsRepository } from "./projects.repository";
import { ProjectsService } from "./projects.service";
import { ProjectWritesRepository } from "./project-writes.repository";
import { PhaseWritesRepository } from "./phases/phase-writes.repository";
import { OwnAssignmentRepository } from "./phases/own-assignment.repository";
import { NotificationsModule } from "../notifications/notifications.module";
import { PhaseNoticeRepository } from "./notify/phase-notice.repository";
import { ProjectNotifier } from "./notify/project-notifier";

@Module({
  imports: [NotificationsModule],
  controllers: [
    ProjectsController,
    PhasesController,
    ProjectFilesController,
    FilesController,
    ClientScheduleController,
  ],
  exports: [ProjectsService, PhasesService, ProjectBriefService],
  providers: [
    ProjectNotifier,
    PhaseNoticeRepository,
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
    OwnAssignmentRepository,
    ProjectFilesService,
    ProjectFilesRepository,
    ClientScheduleService,
    ClientScheduleRepository,
  ],
})
export class ProjectsModule {}
