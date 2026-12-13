import { Module } from "@nestjs/common";
import { OAuthModule } from "../oauth/oauth.module";
import { StaffAccessService } from "./access/staff-access.service";
import { ConsentController } from "./consent.controller";
import { ConsentService } from "./consent.service";
import { ConsentRepository } from "./consent.repository";
import { GrantsModule } from "./grants/grants.module";
import { PolicyModule } from "./policy/policy.module";
import { ConnectionsController } from "./personal/connections.controller";
import { ConnectionsService } from "./personal/connections.service";

@Module({
  imports: [OAuthModule, GrantsModule, PolicyModule],
  controllers: [ConsentController, ConnectionsController],
  providers: [ConsentService, ConsentRepository, StaffAccessService, ConnectionsService],
  exports: [StaffAccessService],
})
export class ConnectedAppsModule {}
