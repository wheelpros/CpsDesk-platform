import { Module } from "@nestjs/common";
import { ClientsModule } from "../clients/clients.module";
import { MyCompanyController } from "./company/my-company.controller";
import { MyCompanyRepository } from "./company/my-company.repository";
import { MyCompanyService } from "./company/my-company.service";
import { MyProfileController } from "./my-profile.controller";
import { MyProfileRepository } from "./my-profile.repository";
import { MyProfileService } from "./my-profile.service";
import { MyTeamController } from "./team/my-team.controller";

/** The signed-in person's own page: their details and, for a client's owner, the company and team. */
@Module({
  imports: [ClientsModule],
  controllers: [MyProfileController, MyCompanyController, MyTeamController],
  exports: [MyProfileService, MyCompanyService],
  providers: [MyProfileService, MyProfileRepository, MyCompanyService, MyCompanyRepository],
})
export class ProfileModule {}
