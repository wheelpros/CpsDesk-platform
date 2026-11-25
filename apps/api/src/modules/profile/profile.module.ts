import { Module } from "@nestjs/common";
import { ClientsModule } from "../clients/clients.module";
import { MyProfileController } from "./my-profile.controller";
import { MyProfileRepository } from "./my-profile.repository";
import { MyProfileService } from "./my-profile.service";
import { MyTeamController } from "./team/my-team.controller";

/** The signed-in person's own page: their details and, for a client, their team. */
@Module({
  imports: [ClientsModule],
  controllers: [MyProfileController, MyTeamController],
  providers: [MyProfileService, MyProfileRepository],
})
export class ProfileModule {}
