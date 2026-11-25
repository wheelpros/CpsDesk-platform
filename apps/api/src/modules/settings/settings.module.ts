import { Module } from "@nestjs/common";
import { TimeZoneController } from "./time-zone/time-zone.controller";
import { TimeZoneRepository } from "./time-zone/time-zone.repository";
import { TimeZoneService } from "./time-zone/time-zone.service";

/** The Director's settings for the agency. */
@Module({
  controllers: [TimeZoneController],
  providers: [TimeZoneService, TimeZoneRepository],
})
export class SettingsModule {}
