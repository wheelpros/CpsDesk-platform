import { Module } from "@nestjs/common";
import { ClientCalendarController } from "./client-calendar/client-calendar.controller";
import { ClientCalendarRepository } from "./client-calendar/client-calendar.repository";
import { ClientCalendarService } from "./client-calendar/client-calendar.service";
import { DashboardViewerService } from "./dashboard-viewer";
import { MyWorkController } from "./my-work/my-work.controller";
import { MyWorkRepository } from "./my-work/my-work.repository";
import { MyWorkService } from "./my-work/my-work.service";
import { TeamWorkController } from "./team-work/team-work.controller";
import { TeamWorkRepository } from "./team-work/team-work.repository";
import { TeamWorkService } from "./team-work/team-work.service";

/** The dashboard: read-only views over phases, posts, leads and reports. */
@Module({
  exports: [ClientCalendarService, MyWorkService, TeamWorkService],
  controllers: [MyWorkController, TeamWorkController, ClientCalendarController],
  providers: [
    DashboardViewerService,
    MyWorkService,
    MyWorkRepository,
    TeamWorkService,
    TeamWorkRepository,
    ClientCalendarService,
    ClientCalendarRepository,
  ],
})
export class DashboardModule {}
