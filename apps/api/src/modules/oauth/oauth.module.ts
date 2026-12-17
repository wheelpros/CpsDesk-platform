import { Module } from "@nestjs/common";
import { DocumentTransport } from "./cimd/transport";
import { CimdService } from "./cimd/cimd.service";
import { GrantsModule } from "../connected-apps/grants/grants.module";
import { ClientsRepository } from "./registrations/clients.repository";
import { OAuthController } from "./oauth.controller";
import { DiscoveryController } from "./discovery/discovery.controller";
import { OAuthService } from "./oauth.service";
import { GrantBindings } from "./provider/grant-bindings";
import { OAuthRedis } from "./provider/oauth-redis";
import { AccessCatalog } from "./access-catalog";
import { StaffRepository } from "./staff.repository";
@Module({
  imports: [GrantsModule],
  controllers: [OAuthController, DiscoveryController],
  providers: [
    DocumentTransport,
    CimdService,
    ClientsRepository,
    OAuthService,
    OAuthRedis,
    GrantBindings,
    StaffRepository,
    AccessCatalog,
  ],
  exports: [
    AccessCatalog,
    ClientsRepository,
    OAuthService,
    OAuthRedis,
    GrantBindings,
    StaffRepository,
  ],
})
export class OAuthModule {}
