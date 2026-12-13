import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from "@nestjs/common";
import {
  confirmDeleteSchema,
  fileAudienceSchema,
  LIBRARY_FILE_MAX_BYTES,
  libraryQuerySchema,
  updateFileSchema,
  uploadOptionsSchema,
  type ConfirmDelete,
  type FileAudience,
  type LibraryFile,
  type LibraryPage,
  type LibraryQuery,
  type UpdateFile,
  type UploadOptions,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { withSpooledUpload } from "../../../core/storage/upload/spool-upload";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { LibraryAudienceService } from "../audience/library-audience.service";
import { LibraryFilesService } from "./library-files.service";

/** The staff Files page. pages.files is checked in the service, with the viewer. */
@Controller("library/files")
export class LibraryFilesController {
  constructor(
    private readonly files: LibraryFilesService,
    private readonly audience: LibraryAudienceService,
  ) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(libraryQuerySchema)) query: LibraryQuery,
  ): Promise<LibraryPage> {
    return this.files.page(agency.id, session.user, query);
  }

  /** multipart/form-data: "options" (JSON) first, then one "file". */
  @Post()
  async upload(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<LibraryFile> {
    const viewer = await this.files.uploader(agency.id, session.user);
    return withSpooledUpload(
      request,
      { field: "file", maxBytes: LIBRARY_FILE_MAX_BYTES },
      (upload, fields) =>
        this.files.upload(agency.id, viewer, upload, optionsOf(fields.options), actor),
    );
  }

  @Patch(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateFileSchema)) input: UpdateFile,
    @CurrentActor() actor: Actor,
  ): Promise<LibraryFile> {
    return this.files.update(agency.id, session.user, id, input, actor);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(confirmDeleteSchema)) _confirm: ConfirmDelete,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.files.remove(agency.id, session.user, id, actor);
  }

  @Put(":id/audience")
  setAudience(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(fileAudienceSchema)) input: FileAudience,
    @CurrentActor() actor: Actor,
  ): Promise<LibraryFile> {
    return this.audience.set(agency, session.user, id, input, actor);
  }

  @Delete(":id/shares/:clientId")
  @HttpCode(HttpStatus.NO_CONTENT)
  stopSharing(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") fileId: string,
    @Param("clientId") clientAccountId: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.audience.stop(agency, session.user, { fileId, clientAccountId }, actor);
  }
}

function optionsOf(json: string | undefined): UploadOptions {
  const parsed = uploadOptionsSchema.safeParse(parseJson(json));
  if (!parsed.success) throw new BadRequestException("options: missing or malformed");
  return parsed.data;
}

function parseJson(json: string | undefined): unknown {
  try {
    return JSON.parse(json ?? "");
  } catch {
    return null;
  }
}
