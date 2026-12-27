import { Module } from "@nestjs/common";
import { DemoAccountsController } from "./accounts/accounts.controller";
import { DemoAccountsRepository } from "./accounts/accounts.repository";
import { DemoAccountsService } from "./accounts/accounts.service";
import { DemoCopiesRepository } from "./copies/copies.repository";
import { DemoEntryController } from "./entry/entry.controller";
import { DemoEntryRepository } from "./entry/entry.repository";
import { DemoEntryService } from "./entry/entry.service";
import { DemoLinksController } from "./links/links.controller";
import { DemoLinksRepository } from "./links/links.repository";
import { DemoLinksService } from "./links/links.service";

@Module({
  controllers: [DemoAccountsController, DemoEntryController, DemoLinksController],
  providers: [
    DemoAccountsRepository,
    DemoAccountsService,
    DemoCopiesRepository,
    DemoEntryRepository,
    DemoEntryService,
    DemoLinksRepository,
    DemoLinksService,
  ],
})
export class DemoModule {}
