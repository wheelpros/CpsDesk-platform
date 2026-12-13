import { Module } from "@nestjs/common";
import { AgencyController } from "./agency.controller";
import { AgencyRepository } from "./agency.repository";
import { AgencyService } from "./agency.service";

@Module({
  controllers: [AgencyController],
  providers: [AgencyService, AgencyRepository],
  exports: [AgencyService],
})
export class AgencyModule {}
