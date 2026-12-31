import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { ContractWritesRepository } from "./build/contract-writes.repository";
import { ContractsController } from "./build/contracts.controller";
import { ContractsRepository } from "./build/contracts.repository";
import { ContractsService } from "./build/contracts.service";
import { MyContractsController } from "./client/my-contracts.controller";
import { MyContractsRepository } from "./client/my-contracts.repository";
import { MyContractsService } from "./client/my-contracts.service";
import { ContractsToSignSource } from "./contracts-to-sign.source";
import { ContractsViewerService } from "./contracts-viewer";
import { ContractContentController } from "./files/contract-content.controller";
import { ContractContentRepository } from "./files/contract-content.repository";
import { ContractContentService } from "./files/contract-content.service";
import { ContractFilesController } from "./files/contract-files.controller";
import { ContractFilesService } from "./files/contract-files.service";
import { ContractNotifier } from "./notify/contract-notifier";
import { ContractRecipientsRepository } from "./notify/contract-recipients.repository";
import { ContractOptionsController } from "./options/contract-options.controller";
import { ContractOptionsRepository } from "./options/contract-options.repository";
import { ContractOptionsService } from "./options/contract-options.service";
import { ContractEndingRepository } from "./reminders/contract-ending.repository";
import { ContractEndingService } from "./reminders/contract-ending.service";
import { ContractSigningController } from "./signing/contract-signing.controller";
import { ContractSigningRepository } from "./signing/contract-signing.repository";
import { ContractSigningService } from "./signing/contract-signing.service";
import { ContractTemplatesController } from "./templates/contract-templates.controller";
import { ContractTemplatesRepository } from "./templates/contract-templates.repository";
import { ContractTemplatesService } from "./templates/contract-templates.service";

/** Contracts between the agency and its clients, on the Documents page. */
@Module({
  imports: [NotificationsModule],
  controllers: [
    ContractsController,
    ContractOptionsController,
    ContractTemplatesController,
    ContractFilesController,
    ContractContentController,
    ContractSigningController,
    MyContractsController,
  ],
  exports: [
    ContractsToSignSource,
    ContractsService,
    ContractOptionsService,
    ContractSigningService,
    MyContractsService,
  ],
  providers: [
    ContractsViewerService,
    ContractsRepository,
    ContractWritesRepository,
    ContractsService,
    ContractOptionsRepository,
    ContractOptionsService,
    ContractTemplatesRepository,
    ContractTemplatesService,
    ContractFilesService,
    ContractContentRepository,
    ContractContentService,
    ContractSigningRepository,
    ContractSigningService,
    ContractRecipientsRepository,
    ContractNotifier,
    ContractEndingRepository,
    ContractEndingService,
    ContractsToSignSource,
    MyContractsRepository,
    MyContractsService,
  ],
})
export class ContractsModule {}
