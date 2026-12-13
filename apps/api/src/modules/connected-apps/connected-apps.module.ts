import { Module } from "@nestjs/common";
import { OAuthModule } from "../oauth/oauth.module";
import { StaffAccessService } from "./access/staff-access.service";
import { ConsentController } from "./consent.controller";
import { ConsentService } from "./consent.service";
import { ConsentRepository } from "./consent.repository";
@Module({
  imports: [OAuthModule],
  controllers: [ConsentController],
  providers: [ConsentService, ConsentRepository, StaffAccessService],
  exports: [StaffAccessService],
})
export class ConnectedAppsModule {}
