import { Module } from "@nestjs/common";
import { HelpCenterController } from "./help-center.controller";
import { HelpCenterRepository } from "./help-center.repository";
import { HelpCenterService } from "./help-center.service";
import { HelpQuestionsController } from "./help-questions.controller";

@Module({
  controllers: [HelpCenterController, HelpQuestionsController],
  providers: [HelpCenterService, HelpCenterRepository],
  exports: [HelpCenterService],
})
export class HelpCenterModule {}
