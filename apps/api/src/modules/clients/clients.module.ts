import { Module } from "@nestjs/common";
import { ClientStaffController } from "./client-staff.controller";
import { ClientStaffRepository } from "./client-staff.repository";
import { ClientStaffService } from "./client-staff.service";
import { ClientDetailsRepository } from "./client-details.repository";
import { ClientScopeService } from "./client-scope";
import { ClientsController } from "./clients.controller";
import { ClientsRepository } from "./clients.repository";
import { ClientsService } from "./clients.service";
import { SignUpQueueController } from "./sign-ups/sign-up-queue.controller";
import { SignUpQueueRepository } from "./sign-ups/sign-up-queue.repository";
import { SignUpQueueService } from "./sign-ups/sign-up-queue.service";

@Module({
  // The sign-up queue first, so /clients/sign-ups never reads as a client id.
  controllers: [SignUpQueueController, ClientStaffController, ClientsController],
  providers: [
    ClientDetailsRepository,
    ClientStaffRepository,
    ClientStaffService,
    ClientScopeService,
    ClientsService,
    ClientsRepository,
    SignUpQueueService,
    SignUpQueueRepository,
  ],
})
export class ClientsModule {}
