import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from "@nestjs/common";
import {
  reorderHelpQuestionsSchema,
  saveHelpQuestionSchema,
  type HelpQuestion,
  type HelpQuestionList,
  type ReorderHelpQuestions,
  type SaveHelpQuestion,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../core/audit/current-actor";
import { ZodPipe } from "../../core/http/zod.pipe";
import { RequirePermission } from "../../core/permissions/permission.guard";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { HelpCenterService } from "./help-center.service";

/** Writing the Help Center, under Settings. */
@Controller("settings/help-questions")
@RequirePermission("help.manage")
export class HelpQuestionsController {
  constructor(private readonly helpCenter: HelpCenterService) {}

  @Get()
  list(@CurrentAgency() agency: AgencyRow): Promise<HelpQuestionList> {
    return this.helpCenter.listQuestions(agency.id);
  }

  @Post()
  add(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(saveHelpQuestionSchema)) input: SaveHelpQuestion,
    @CurrentActor() actor: Actor,
  ): Promise<HelpQuestion> {
    return this.helpCenter.add(agency.id, input, actor);
  }

  @Put("order")
  reorder(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(reorderHelpQuestionsSchema)) { ids }: ReorderHelpQuestions,
    @CurrentActor() actor: Actor,
  ): Promise<HelpQuestionList> {
    return this.helpCenter.reorder(agency.id, ids, actor);
  }

  @Put(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Body(new ZodPipe(saveHelpQuestionSchema)) input: SaveHelpQuestion,
    @CurrentActor() actor: Actor,
  ): Promise<HelpQuestion> {
    return this.helpCenter.update(agency.id, id, input, actor);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.helpCenter.remove(agency.id, id, actor);
  }
}
