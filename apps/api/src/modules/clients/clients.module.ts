import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { ClientAccountsController } from "./accounts/client-accounts.controller";
import { ClientAccountsRepository } from "./accounts/client-accounts.repository";
import { ClientAccountsService } from "./accounts/client-accounts.service";
import { ClientDetailsService } from "./details/client-details.service";
import { ClientInvitesRepository } from "./invitations/client-invites.repository";
import { ClientInvitesService } from "./invitations/client-invites.service";
import { InvitationMailer } from "../../core/auth/account-tokens/invitation/invitation.mailer";
import { ClientDetailsRepository } from "./details/client-details.repository";
import { ClientScopeService } from "./client-scope";
import { ClientStaffController } from "./staff/client-staff.controller";
import { ClientStaffRepository } from "./staff/client-staff.repository";
import { ClientStaffService } from "./staff/client-staff.service";
import { CompanyDirectoryRepository } from "./directory/company-directory.repository";
import { CompanyDirectoryService } from "./directory/company-directory.service";
import { ClientsController } from "./clients.controller";
import { ClientsRepository } from "./clients.repository";
import { ClientsService } from "./clients.service";
import { SignUpQueueController } from "./sign-ups/sign-up-queue.controller";
import { SignUpQueueRepository } from "./sign-ups/sign-up-queue.repository";
import { SignUpQueueService } from "./sign-ups/sign-up-queue.service";
import { ApprovalHandoverNotifier } from "./team/approval-handover.notifier";
import { ClientTeamInvitesRepository } from "./team/client-team-invites.repository";
import { ClientTeamRepository } from "./team/client-team.repository";
import { ClientTeamService } from "./team/client-team.service";

@Module({
  imports: [NotificationsModule],
  // The sign-up queue first, so /clients/sign-ups never reads as a client id.
  controllers: [
    SignUpQueueController,
    ClientStaffController,
    ClientAccountsController,
    ClientsController,
  ],
  providers: [
    ClientScopeService,
    CompanyDirectoryRepository,
    CompanyDirectoryService,
    ClientsService,
    ClientsRepository,
    ClientDetailsService,
    ClientDetailsRepository,
    ClientInvitesService,
    ClientInvitesRepository,
    InvitationMailer,
    ClientStaffService,
    ClientStaffRepository,
    ClientAccountsService,
    ClientAccountsRepository,
    SignUpQueueService,
    SignUpQueueRepository,
    ApprovalHandoverNotifier,
    ClientTeamService,
    ClientTeamRepository,
    ClientTeamInvitesRepository,
  ],
  exports: [
    ClientDetailsService,
    CompanyDirectoryService,
    ClientsService,
    ClientTeamService,
    ClientInvitesService,
  ],
})
export class ClientsModule {}
