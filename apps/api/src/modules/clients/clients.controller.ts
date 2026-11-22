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
  Put,
  Query,
} from "@nestjs/common";
import {
  clientNoteSchema,
  createClientAccountSchema,
  deleteClientSchema,
  updateClientDetailsSchema,
  type ClientNote,
  type DeleteClient,
  type UpdateClientDetails,
  pageQuerySchema,
  type ClientAccount,
  type ClientPage,
  type ClientProfile,
  type CreateClientAccount,
  type PageQuery,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../core/audit/current-actor";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/session.service";
import { ZodPipe } from "../../core/http/zod.pipe";
import { RequirePermission } from "../../core/permissions/permission.guard";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ClientsService } from "./clients.service";

@Controller("clients")
export class ClientsController {
  constructor(private readonly clients: ClientsService) {}

  @Get()
  @RequirePermission("clients.details")
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(pageQuerySchema)) query: PageQuery,
  ): Promise<ClientPage> {
    return this.clients.page(agency.id, session.user, query);
  }

  @Get(":id")
  @RequirePermission("clients.details")
  profile(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<ClientProfile> {
    return this.clients.profile(agency.id, session.user, id);
  }

  @Patch(":id")
  @RequirePermission("clients.edit")
  updateDetails(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateClientDetailsSchema)) input: UpdateClientDetails,
    @CurrentActor() actor: Actor,
  ): Promise<ClientProfile> {
    return this.clients.updateDetails(agency.id, session.user, id, input, actor);
  }

  /** The viewer's own note: nobody else reads it. */
  @Put(":id/note")
  @RequirePermission("clients.edit")
  @HttpCode(HttpStatus.NO_CONTENT)
  saveNote(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(clientNoteSchema)) input: ClientNote,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.clients.saveNote(agency.id, session.user, id, input.body, actor);
  }

  /** Permanent: the client and everything of theirs, for privacy requests as before. */
  @Delete(":id")
  @RequirePermission("clients.delete")
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(deleteClientSchema)) input: DeleteClient,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.clients.delete(agency.id, session.user, id, input, actor);
  }

  @Post()
  @RequirePermission("clients.edit")
  create(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(createClientAccountSchema)) input: CreateClientAccount,
    @CurrentActor() actor: Actor,
  ): Promise<ClientAccount> {
    return this.clients.create(agency.id, input, actor);
  }
}
