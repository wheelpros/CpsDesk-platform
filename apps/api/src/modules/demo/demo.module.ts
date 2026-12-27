import { Module } from "@nestjs/common";
import { DemoAccountsController } from "./accounts/accounts.controller";
import { DemoAccountsRepository } from "./accounts/accounts.repository";
import { DemoAccountsService } from "./accounts/accounts.service";
import { DemoCopiesModule } from "./copies/copies.module";
import { HoldCopyMail } from "./copies/hold-copy-mail";
import { DemoEntryController } from "./entry/entry.controller";
import { DemoEntryRepository } from "./entry/entry.repository";
import { DemoEntryService } from "./entry/entry.service";
import { DemoAllowanceController } from "./limits/allowance.controller";
import { DemoCountsRepository } from "./limits/demo-counts.repository";
import { DemoCountsService } from "./limits/demo-counts.service";
import { DemoLinksController } from "./links/links.controller";
import { DemoLinksRepository } from "./links/links.repository";
import { DemoLinksService } from "./links/links.service";

@Module({
  imports: [DemoCopiesModule],
  controllers: [
    DemoAccountsController,
    DemoAllowanceController,
    DemoEntryController,
    DemoLinksController,
  ],
  providers: [
    DemoAccountsRepository,
    DemoAccountsService,
    DemoCountsRepository,
    DemoCountsService,
    DemoEntryRepository,
    DemoEntryService,
    DemoLinksRepository,
    DemoLinksService,
    HoldCopyMail,
  ],
  exports: [DemoCountsService],
})
export class DemoModule {}
