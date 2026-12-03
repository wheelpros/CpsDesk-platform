import { Module } from "@nestjs/common";
import { FilesController, ProjectFilesController } from "./files/project-files.controller";
import { ProjectFilesRepository } from "./files/project-files.repository";
import { ProjectFilesService } from "./files/project-files.service";
import { PhasesController } from "./phases/phases.controller";
import { PhasesRepository } from "./phases/phases.repository";
import { MyPhaseService } from "./phases/my-phase.service";
import { PhasesService } from "./phases/phases.service";
import { ClientScheduleController } from "./schedule/client-schedule.controller";
import { ClientScheduleRepository } from "./schedule/client-schedule.repository";
import { ClientScheduleService } from "./schedule/client-schedule.service";
import { ProjectPeopleRepository } from "./project-people.repository";
import { ProjectViewerService } from "./project-viewer";
import { ProjectsController } from "./projects.controller";
import { ProjectsRepository } from "./projects.repository";
import { ProjectsService } from "./projects.service";
import { ProjectWritesRepository } from "./project-writes.repository";
import { PhaseWritesRepository } from "./phases/phase-writes.repository";
import { OwnAssignmentRepository } from "./phases/own-assignment.repository";

@Module({
  controllers: [
    ProjectsController,
    PhasesController,
    ProjectFilesController,
    FilesController,
    ClientScheduleController,
  ],
  providers: [
    ProjectViewerService,
    ProjectsService,
    ProjectsRepository,
    ProjectWritesRepository,
    ProjectPeopleRepository,
    PhasesService,
    PhasesRepository,
    PhaseWritesRepository,
    MyPhaseService,
    OwnAssignmentRepository,
    ProjectFilesService,
    ProjectFilesRepository,
    ClientScheduleService,
    ClientScheduleRepository,
  ],
})
export class ProjectsModule {}
