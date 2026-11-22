import { Module } from "@nestjs/common";
import { ClientInvitationMailer } from "../clients/invitations/client-invitation.mailer";
import { MyProfileController } from "./my-profile.controller";
import { MyProfileRepository } from "./my-profile.repository";
import { MyProfileService } from "./my-profile.service";
import { MyTeamController } from "./team/my-team.controller";
import { MyTeamRepository } from "./team/my-team.repository";
import { MyTeamService } from "./team/my-team.service";

/** The signed-in person's own page: their details and, for a client, their team. */
@Module({
  controllers: [MyProfileController, MyTeamController],
  providers: [
    MyProfileService,
    MyProfileRepository,
    MyTeamService,
    MyTeamRepository,
    ClientInvitationMailer,
  ],
})
export class ProfileModule {}
