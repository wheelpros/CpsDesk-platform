import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { AnswerRepository } from "./answer/answer.repository";
import { TeamAnswerService } from "./answer/answer.service";
import { WaitingFormsSource } from "./notify/waiting-forms.source";
import { ResultsRepository } from "./results/results.repository";
import { TeamResultsService } from "./results/results.service";
import { SendRepository } from "./send/send.repository";
import { TeamFormDeletionRepository } from "./send/team-form-deletion.repository";
import { TeamViewers } from "./team-viewer";
import { TeamFormsController } from "./team-forms.controller";
import { TeamRepository } from "./team.repository";
import { TeamFormsService } from "./team.service";

@Module({
  imports: [NotificationsModule],
  controllers: [TeamFormsController],
  providers: [
    TeamViewers,
    TeamFormsService,
    TeamRepository,
    SendRepository,
    TeamFormDeletionRepository,
    TeamAnswerService,
    AnswerRepository,
    TeamResultsService,
    ResultsRepository,
    WaitingFormsSource,
  ],
  exports: [WaitingFormsSource, TeamFormsService, TeamAnswerService, TeamResultsService],
})
export class TeamFormsModule {}
