import { Module } from "@nestjs/common";
import { ClientAccountsController } from "./client-accounts.controller";
import { ClientAccountsRepository } from "./client-accounts.repository";
import { ClientAccountsService } from "./client-accounts.service";
import { ClientDetailsService } from "./client-details.service";
import { ClientInvitesRepository } from "./client-invites.repository";
import { ClientInvitesService } from "./client-invites.service";
import { ClientInvitationMailer } from "./invitations/client-invitation.mailer";
import { ClientDetailsRepository } from "./client-details.repository";
import { ClientScopeService } from "./client-scope";
import { ClientStaffController } from "./client-staff.controller";
import { ClientStaffRepository } from "./client-staff.repository";
import { ClientStaffService } from "./client-staff.service";
import { ClientsController } from "./clients.controller";
import { ClientsRepository } from "./clients.repository";
import { ClientsService } from "./clients.service";
import { SignUpQueueController } from "./sign-ups/sign-up-queue.controller";
import { SignUpQueueRepository } from "./sign-ups/sign-up-queue.repository";
import { SignUpQueueService } from "./sign-ups/sign-up-queue.service";

@Module({
  // The sign-up queue first, so /clients/sign-ups never reads as a client id.
  controllers: [
    SignUpQueueController,
    ClientStaffController,
    ClientAccountsController,
    ClientsController,
  ],
  providers: [
    ClientScopeService,
    ClientsService,
    ClientsRepository,
    ClientDetailsService,
    ClientDetailsRepository,
    ClientInvitesService,
    ClientInvitesRepository,
    ClientInvitationMailer,
    ClientStaffService,
    ClientStaffRepository,
    ClientAccountsService,
    ClientAccountsRepository,
    SignUpQueueService,
    SignUpQueueRepository,
  ],
  exports: [ClientsService],
})
export class ClientsModule {}
