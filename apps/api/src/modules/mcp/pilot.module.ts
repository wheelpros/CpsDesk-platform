import { Module } from "@nestjs/common";
import { OAuthController } from "../oauth/oauth.controller";
import { PilotService } from "../oauth/pilot.service";
import { ConsentController } from "../connected-apps/consent.controller";
import { McpController } from "./mcp.controller";
@Module({
  controllers: [OAuthController, McpController, ConsentController],
  providers: [PilotService],
})
export class PilotModule {}
