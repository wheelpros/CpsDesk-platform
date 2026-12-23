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
  Query,
  Req,
  Res,
  StreamableFile,
} from "@nestjs/common";
import {
  FORM_FILE_MAX_BYTES,
  deleteTeamFormSchema,
  pageQuerySchema,
  sendTeamFormSchema,
  teamFormState,
  teamSubmission,
  type DeleteTeamForm,
  type PageQuery,
  type SendTeamForm,
  type TeamSubmission,
} from "@cpsdesk/contracts";
import type { AgencyRow, Actor } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../core/audit/current-actor";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../core/http/api-request";
import { ZodPipe } from "../../core/http/zod.pipe";
import { contentDisposition } from "../../core/storage/content-disposition";
import { withSpooledUpload } from "../../core/storage/upload/spool-upload";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { TeamFormsService } from "./team.service";
import { TeamAnswerService } from "./answer/answer.service";
import { TeamResultsService } from "./results/results.service";

@Controller("team-forms")
export class TeamFormsController {
  constructor(
    private readonly forms: TeamFormsService,
    private readonly answers: TeamAnswerService,
    private readonly results: TeamResultsService,
  ) {}
  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(pageQuerySchema)) query: PageQuery,
  ) {
    return this.forms.page(agency.id, session.user, query);
  }
  @Get("people")
  people(@CurrentAgency() agency: AgencyRow, @CurrentSession() session: ActiveSession) {
    return this.forms.options(agency.id, session.user);
  }
  @Post()
  send(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(sendTeamFormSchema)) input: SendTeamForm,
    @CurrentActor() actor: Actor,
  ) {
    return this.forms.send(agency, session.user, input, actor);
  }
  @Get(":id")
  open(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ) {
    return this.forms.detail(agency.id, session.user, id);
  }
  @Put(":id/state")
  state(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(teamFormState)) input: { closed: boolean },
    @CurrentActor() actor: Actor,
  ) {
    return this.forms.state(agency.id, session.user, id, input.closed, actor);
  }
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(deleteTeamFormSchema)) { answered }: DeleteTeamForm,
    @CurrentActor() actor: Actor,
  ) {
    return this.forms.delete(agency.id, session.user, id, answered, actor);
  }
  @Post(":id/questions/:questionId/file")
  async upload(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("questionId") questionId: string,
    @Req() request: ApiRequest,
  ) {
    const save = await this.answers.uploader(agency.id, session.user, id, questionId);
    return withSpooledUpload(request, { field: "file", maxBytes: FORM_FILE_MAX_BYTES }, save);
  }
  @Post(":id/submit")
  @HttpCode(HttpStatus.NO_CONTENT)
  submit(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(teamSubmission)) input: TeamSubmission,
    @CurrentActor() actor: Actor,
  ) {
    return this.answers.submit(agency.id, session.user, id, input, actor);
  }
  @Get(":id/results")
  pageOfResults(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Query(new ZodPipe(pageQuerySchema)) query: PageQuery,
  ) {
    return this.results.page(agency.id, session.user, id, query.page);
  }
  @Get(":id/export")
  async export(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const { body, fileName } = await this.results.export(agency, session.user, id, actor);
    void reply
      .header("content-disposition", contentDisposition("attachment", fileName))
      .header("cache-control", "no-store");
    return new StreamableFile(body, {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
  }
  @Get(":id/files/:fileId")
  async download(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("fileId") fileId: string,
    @CurrentActor() actor: Actor,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const url = await this.results.link(agency.id, session.user, id, fileId, actor);
    void reply.header("cache-control", "no-store").redirect(url, HttpStatus.FOUND);
  }
}
