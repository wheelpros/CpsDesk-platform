import { Controller, Delete, Get, Param, Post, Put, Query, Req, Res } from "@nestjs/common";
import { DOCUMENT_MAX_BYTES, IMAGE_MAX_BYTES, type Phase, type Project } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { z } from "zod";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/session.service";
import type { ApiRequest } from "../../../core/http/api-request";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { contentDisposition } from "../../../core/storage/content-disposition";
import { readUpload } from "../../../core/storage/read-upload";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import {
  isImagePurpose,
  PHASE_FILE_KINDS,
  ProjectFilesService,
  type PhaseFileKind,
} from "./project-files.service";

const kindSchema = z.object({ kind: z.enum(["team", "client", "gallery"]) });

/** Uploads are multipart/form-data with one file field, "file". */
@Controller("projects/:projectId")
export class ProjectFilesController {
  constructor(private readonly files: ProjectFilesService) {}

  @Post("phases/:phaseId/files")
  async addFile(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Query(new ZodPipe(kindSchema)) query: { kind: PhaseFileKind },
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    const purpose = PHASE_FILE_KINDS[query.kind];
    const limit = isImagePurpose(purpose) ? IMAGE_MAX_BYTES : DOCUMENT_MAX_BYTES;
    const upload = await readUpload(request, "file", limit);
    return this.files.addToPhase(
      agency.id,
      session.user,
      { projectId, phaseId },
      purpose,
      upload,
      actor,
    );
  }

  @Delete("phases/:phaseId/files/:fileId")
  removeFile(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Param("fileId") fileId: string,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.files.removeFromPhase(
      agency.id,
      session.user,
      { projectId, phaseId },
      { id: fileId },
      actor,
    );
  }

  @Put("phases/:phaseId/cover")
  async setCover(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    const upload = await readUpload(request, "file", IMAGE_MAX_BYTES);
    return this.files.addToPhase(
      agency.id,
      session.user,
      { projectId, phaseId },
      "phase_cover",
      upload,
      actor,
    );
  }

  @Delete("phases/:phaseId/cover")
  removeCover(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Param("phaseId") phaseId: string,
    @CurrentActor() actor: Actor,
  ): Promise<Phase> {
    return this.files.removeFromPhase(
      agency.id,
      session.user,
      { projectId, phaseId },
      { purpose: "phase_cover" },
      actor,
    );
  }

  @Put("image")
  async setImage(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<Project> {
    const upload = await readUpload(request, "file", IMAGE_MAX_BYTES);
    return this.files.setProjectImage(agency.id, session.user, projectId, upload, actor);
  }

  @Delete("image")
  removeImage(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("projectId") projectId: string,
    @CurrentActor() actor: Actor,
  ): Promise<Project> {
    return this.files.removeProjectImage(agency.id, session.user, projectId, actor);
  }
}

/**
 * Every stored file is served from here and nowhere else, after the same
 * checks as the page it belongs to. Pictures show inline; documents always
 * download, and nothing served can run as part of the portal.
 */
@Controller("files")
export class FilesController {
  constructor(private readonly files: ProjectFilesService) {}

  @Get(":id")
  async download(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    const { file, bytes } = await this.files.download(agency.id, session.user, id);
    void reply
      .header("content-type", file.contentType)
      .header("content-length", bytes.length)
      .header(
        "content-disposition",
        contentDisposition(isImagePurpose(file.purpose) ? "inline" : "attachment", file.name),
      )
      .header("cache-control", "private, max-age=31536000, immutable")
      .header("etag", `"${file.sha256}"`)
      .header("content-security-policy", "default-src 'none'; sandbox");
    return bytes;
  }
}
