import { Module } from "@nestjs/common";
import { FilesController, ProjectFilesController } from "./files/project-files.controller";
import { ProjectFilesRepository } from "./files/project-files.repository";
import { ProjectFilesService } from "./files/project-files.service";
import { PhasesController } from "./phases/phases.controller";
import { PhasesRepository } from "./phases/phases.repository";
import { PhasesService } from "./phases/phases.service";
import { ProjectPeopleRepository } from "./project-people.repository";
import { ProjectViewerService } from "./project-viewer";
import { ProjectsController } from "./projects.controller";
import { ProjectsRepository } from "./projects.repository";
import { ProjectsService } from "./projects.service";

@Module({
  controllers: [ProjectsController, PhasesController, ProjectFilesController, FilesController],
  providers: [
    ProjectViewerService,
    ProjectsService,
    ProjectsRepository,
    ProjectPeopleRepository,
    PhasesService,
    PhasesRepository,
    ProjectFilesService,
    ProjectFilesRepository,
  ],
})
export class ProjectsModule {}
