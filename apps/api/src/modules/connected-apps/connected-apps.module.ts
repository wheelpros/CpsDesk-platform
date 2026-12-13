import { Module } from "@nestjs/common";
import { OAuthModule } from "../oauth/oauth.module";
import { ConsentController } from "./consent.controller";
import { ConsentService } from "./consent.service";
import { ConsentRepository } from "./consent.repository";
@Module({
  imports: [OAuthModule],
  controllers: [ConsentController],
  providers: [ConsentService, ConsentRepository],
})
export class ConnectedAppsModule {}
