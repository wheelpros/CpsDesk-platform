import { Module } from "@nestjs/common";
import { DashboardViewerService } from "./dashboard-viewer";
import { MyWorkController } from "./my-work/my-work.controller";
import { MyWorkRepository } from "./my-work/my-work.repository";
import { MyWorkService } from "./my-work/my-work.service";

/** The dashboard: read-only views over the projects' phases. */
@Module({
  controllers: [MyWorkController],
  providers: [DashboardViewerService, MyWorkService, MyWorkRepository],
})
export class DashboardModule {}
