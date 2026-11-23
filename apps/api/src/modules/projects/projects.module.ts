import { Module } from "@nestjs/common";
import { ProjectPeopleRepository } from "./project-people.repository";
import { ProjectViewerService } from "./project-viewer";
import { ProjectsController } from "./projects.controller";
import { ProjectsRepository } from "./projects.repository";
import { ProjectsService } from "./projects.service";

@Module({
  controllers: [ProjectsController],
  providers: [ProjectViewerService, ProjectsService, ProjectsRepository, ProjectPeopleRepository],
})
export class ProjectsModule {}
