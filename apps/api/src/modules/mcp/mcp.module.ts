import { Module } from "@nestjs/common";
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
  imports: [OAuthModule, ConnectedAppsModule, GrantsModule],
  controllers: [McpController, ActivityController],
  providers: [
    AuthorizationService,
    McpService,
    ToolRegistry,
    ActivityRepository,
    ActivityService,
    CallBudget,
    CallService,
  ],
})
export class McpModule {}
