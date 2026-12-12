import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import {
  folderNameSchema,
  type FolderName,
  type LibraryFolder,
  type LibraryFolders,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { LibraryFoldersService } from "./library-folders.service";

@Controller("library/folders")
export class LibraryFoldersController {
  constructor(private readonly folders: LibraryFoldersService) {}

  @Get()
  list(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<LibraryFolders> {
    return this.folders.list(agency.id, session.user);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(folderNameSchema)) input: FolderName,
    @CurrentActor() actor: Actor,
  ): Promise<LibraryFolder> {
    return this.folders.create(agency.id, session.user, input.name, actor);
  }

  @Patch(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  rename(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(folderNameSchema)) input: FolderName,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.folders.rename(agency.id, session.user, id, input.name, actor);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.folders.remove(agency.id, session.user, id, actor);
  }
}
