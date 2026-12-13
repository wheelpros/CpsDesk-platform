import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import {
  FORM_FILE_MAX_BYTES,
  myFormsQuerySchema,
  saveDraftSchema,
  submitFormSchema,
  type MyForm,
  type MyFormPage,
  type MyFormsQuery,
  type SaveDraft,
  type SubmitForm,
  type UploadedAnswerFile,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { withSpooledUpload } from "../../../core/storage/upload/spool-upload";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { MyFormsService } from "./my-forms.service";

/** A client's own forms. Staff get a 403 from the service. */
@Controller("me/forms")
export class MyFormsController {
  constructor(private readonly forms: MyFormsService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(myFormsQuerySchema)) query: MyFormsQuery,
  ): Promise<MyFormPage> {
    return this.forms.page(agency.id, session.user, query);
  }

  @Get(":id")
  open(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<MyForm> {
    return this.forms.open(agency.id, session.user, id);
  }

  @Put(":id/draft")
  @HttpCode(HttpStatus.NO_CONTENT)
  saveDraft(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(saveDraftSchema)) draft: SaveDraft,
  ): Promise<void> {
    return this.forms.saveDraft(agency.id, session.user, id, draft);
  }

  /** multipart/form-data with one "file". */
  @Post(":id/questions/:questionId/file")
  async upload(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") formId: string,
    @Param("questionId") questionId: string,
    @Req() request: ApiRequest,
  ): Promise<UploadedAnswerFile> {
    const at = { formId, questionId };
    const viewer = await this.forms.uploader(agency.id, session.user, at);
    return withSpooledUpload(request, { field: "file", maxBytes: FORM_FILE_MAX_BYTES }, (upload) =>
      this.forms.upload(agency.id, viewer, at, upload),
    );
  }

  @Post(":id/submit")
  @HttpCode(HttpStatus.NO_CONTENT)
  submit(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(submitFormSchema)) input: SubmitForm,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.forms.submit(agency, session.user, id, input, actor);
  }

  @Get(":id/files/:fileId")
  async download(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("fileId") fileId: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    const link = await this.forms.downloadLink(agency.id, session.user, id, fileId);
    void reply.header("cache-control", "no-store").redirect(link, HttpStatus.FOUND);
  }
}
