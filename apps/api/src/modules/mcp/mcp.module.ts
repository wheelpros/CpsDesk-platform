import { Module } from "@nestjs/common";
import { OAuthModule } from "../oauth/oauth.module";
import { ConnectedAppsModule } from "../connected-apps/connected-apps.module";
import { McpController } from "./mcp.controller";
import { AuthorizationService } from "./access/authorization.service";
import { McpService } from "./mcp.service";
@Module({
  imports: [OAuthModule, ConnectedAppsModule],
  controllers: [McpController],
  providers: [AuthorizationService, McpService],
})
export class McpModule {}
