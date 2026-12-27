import { Module } from "@nestjs/common";
import { DemoCopiesModule } from "../demo/copies/copies.module";
import { AgencyController } from "./agency.controller";
import { AgencyRepository } from "./agency.repository";
import { AgencyService } from "./agency.service";

@Module({
  imports: [DemoCopiesModule],
  controllers: [AgencyController],
  providers: [AgencyService, AgencyRepository],
  exports: [AgencyService],
})
export class AgencyModule {}
