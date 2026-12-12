import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import {
  sharedFilesQuerySchema,
  type SharedFilePage,
  type SharedFilesQuery,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { SharedFilesService } from "./shared-files.service";

/** What was shared with the signed-in client's company. Staff get 403 here. */
@Controller("library/shared")
export class SharedFilesController {
  constructor(private readonly shared: SharedFilesService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(sharedFilesQuerySchema)) query: SharedFilesQuery,
  ): Promise<SharedFilePage> {
    return this.shared.page(agency.id, session.user, query);
  }

  @Post(":id/seen")
  @HttpCode(HttpStatus.NO_CONTENT)
  markSeen(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<void> {
    return this.shared.markSeen(agency.id, session.user, id);
  }
}
