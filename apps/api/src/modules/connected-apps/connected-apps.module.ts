import { Module } from "@nestjs/common";
import { AgencyModule } from "../agency/agency.module";
import { OAuthModule } from "../oauth/oauth.module";
import { StaffAccessService } from "./access/staff-access.service";
import { ConsentController } from "./consent/consent.controller";
import { DirectorController } from "./director/director.controller";
import { DirectorGuard } from "./director/director.guard";
import { DirectorService } from "./director/director.service";
import { OverviewRepository } from "./director/overview.repository";
import { PolicyChangesRepository } from "./director/policy-changes.repository";
import { ConsentService } from "./consent/consent.service";
import { ConsentRepository } from "./consent/consent.repository";
import { GrantsModule } from "./grants/grants.module";
import { PolicyModule } from "./policy/policy.module";
import { ConnectionsController } from "./personal/connections.controller";
import { ConnectionsService } from "./personal/connections.service";

@Module({
  imports: [AgencyModule, OAuthModule, GrantsModule, PolicyModule],
  controllers: [ConsentController, ConnectionsController, DirectorController],
  providers: [
    ConsentService,
    ConsentRepository,
    StaffAccessService,
    ConnectionsService,
    DirectorGuard,
    DirectorService,
    OverviewRepository,
    PolicyChangesRepository,
  ],
  exports: [StaffAccessService],
})
export class ConnectedAppsModule {}
