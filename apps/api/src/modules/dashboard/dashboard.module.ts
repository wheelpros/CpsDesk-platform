import { Module } from "@nestjs/common";
import { DashboardViewerService } from "./dashboard-viewer";
import { MyWorkController } from "./my-work/my-work.controller";
import { MyWorkRepository } from "./my-work/my-work.repository";
import { MyWorkService } from "./my-work/my-work.service";
import { TeamWorkController } from "./team-work/team-work.controller";
import { TeamWorkRepository } from "./team-work/team-work.repository";
import { TeamWorkService } from "./team-work/team-work.service";

/** The dashboard: read-only views over the projects' phases. */
@Module({
  controllers: [MyWorkController, TeamWorkController],
  providers: [
    DashboardViewerService,
    MyWorkService,
    MyWorkRepository,
    TeamWorkService,
    TeamWorkRepository,
  ],
})
export class DashboardModule {}
