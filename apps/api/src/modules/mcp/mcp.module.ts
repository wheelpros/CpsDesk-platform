import { Module } from "@nestjs/common";
import { SummaryRead } from "../dashboard/my-work/summary.mcp";
import { ClientReads } from "../clients/directory/clients.mcp";
import { ProjectReads } from "../projects/briefs/projects.mcp";
import { MeetingReads } from "../meetings/schedule/meetings.mcp";
import { AppointmentReads } from "../meetings/schedule/appointments.mcp";
import { NotificationReads } from "../notifications/inbox/notifications.mcp";
import { AnnouncementReads } from "../announcements/announcements.mcp";
import { DashboardModule } from "../dashboard/dashboard.module";
import { ClientsModule } from "../clients/clients.module";
import { ProjectsModule } from "../projects/projects.module";
import { MeetingsModule } from "../meetings/meetings.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { AnnouncementsModule } from "../announcements/announcements.module";
import { OAuthModule } from "../oauth/oauth.module";
import { ConnectedAppsModule } from "../connected-apps/connected-apps.module";
import { GrantsModule } from "../connected-apps/grants/grants.module";
import { McpController } from "./mcp.controller";
import { AuthorizationService } from "./access/authorization.service";
import { McpService } from "./mcp.service";
import { ToolRegistry } from "./registry/tool-registry";
import { ActivityController } from "./activity/activity.controller";
import { ActivityService } from "./activity/activity.service";
import { ActivityRepository } from "./activity/activity.repository";
import { CallBudget } from "./limits/call-budget";
import { CallService } from "./transport/call.service";

@Module({
  imports: [
    DashboardModule,
    ClientsModule,
    ProjectsModule,
    MeetingsModule,
    NotificationsModule,
    AnnouncementsModule,
    OAuthModule,
    ConnectedAppsModule,
    GrantsModule,
  ],
  controllers: [McpController, ActivityController],
  providers: [
    AuthorizationService,
    McpService,
    ToolRegistry,
    SummaryRead,
    ClientReads,
    ProjectReads,
    MeetingReads,
    AppointmentReads,
    NotificationReads,
    AnnouncementReads,
    ActivityRepository,
    ActivityService,
    CallBudget,
    CallService,
  ],
})
export class McpModule {}
