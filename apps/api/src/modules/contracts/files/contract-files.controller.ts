import { Controller, Param, Post, Req } from "@nestjs/common";
import {
  CONTRACT_FILE_MAX_BYTES,
  contractVersionSchema,
  uploadContractSchema,
  type ContractDetail,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import type { ApiRequest } from "../../../core/http/api-request";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { withSpooledUpload } from "../../../core/storage/upload/spool-upload";
import { uploadOptions } from "../../../core/storage/upload/upload-options";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ContractFilesService } from "./contract-files.service";

const PDF_FIELD = { field: "file", maxBytes: CONTRACT_FILE_MAX_BYTES };

/** multipart/form-data: "options" (JSON) first, then one PDF as "file". */
@Controller("contracts")
@RequirePermission("pages.files")
export class ContractFilesController {
  constructor(private readonly files: ContractFilesService) {}

  @Post("upload")
  async upload(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<ContractDetail> {
    await this.files.checkUploader(agency.id, session.user);
    return withSpooledUpload(request, PDF_FIELD, (upload, { options }) =>
      this.files.upload(
        agency.id,
        session.user,
        upload,
        uploadOptions(uploadContractSchema, options),
        actor,
      ),
    );
  }

  @Post(":id/file")
  async replace(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Req() request: ApiRequest,
    @CurrentActor() actor: Actor,
  ): Promise<ContractDetail> {
    await this.files.checkReplacer(agency.id, session.user, id);
    return withSpooledUpload(request, PDF_FIELD, (upload, { options }) => {
      const version = uploadOptions(contractVersionSchema, options);
      return this.files.replace(agency.id, session.user, id, upload, version, actor);
    });
  }
}
