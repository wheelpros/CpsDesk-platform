import { Module } from "@nestjs/common";
import { PhasesController } from "./phases/phases.controller";
import { PhasesRepository } from "./phases/phases.repository";
import { PhasesService } from "./phases/phases.service";
import { ProjectPeopleRepository } from "./project-people.repository";
import { ProjectViewerService } from "./project-viewer";
import { ProjectsController } from "./projects.controller";
import { ProjectsRepository } from "./projects.repository";
import { ProjectsService } from "./projects.service";

@Module({
  controllers: [ProjectsController, PhasesController],
  providers: [
    ProjectViewerService,
    ProjectsService,
    ProjectsRepository,
    ProjectPeopleRepository,
    PhasesService,
    PhasesRepository,
  ],
})
export class ProjectsModule {}
