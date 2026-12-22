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
  deleteClientSchema,
  inviteClientSchema,
  pageQuerySchema,
  updateClientDetailsSchema,
  type ClientMember,
  type ClientNote,
  type ClientPage,
  type ClientProfile,
  type CreatedClient,
  type DeleteClient,
  type InviteClient,
  type PageQuery,
  type UpdateClientDetails,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../core/audit/current-actor";
import { CurrentSession } from "../../core/auth/auth.guard";
import type { ActiveSession } from "../../core/auth/sessions/session.service";
import { ZodPipe } from "../../core/http/zod.pipe";
import { staffReads } from "../../core/permissions/staff-reads";
import { RequirePermission } from "../../core/permissions/permission.guard";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ClientDetailsService } from "./details/client-details.service";
import { ClientInvitesService } from "./invitations/client-invites.service";
import { ClientsService } from "./clients.service";

@Controller("clients")
export class ClientsController {
  constructor(
    private readonly clients: ClientsService,
    private readonly details: ClientDetailsService,
    private readonly invites: ClientInvitesService,
  ) {}

  @Get()
  @RequirePermission(staffReads.clients)
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(pageQuerySchema)) query: PageQuery,
  ): Promise<ClientPage> {
    return this.clients.page(agency.id, session.user, query);
  }

  /** Creates the account and its owner, and emails the owner a link to choose a password. */
  @Post()
  @RequirePermission("clients.approve")
  invite(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(inviteClientSchema)) input: InviteClient,
    @CurrentActor() actor: Actor,
  ): Promise<CreatedClient> {
    return this.invites.invite(agency, session.user, input, actor);
  }

  @Get(":id")
  @RequirePermission(staffReads.clients)
  profile(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<ClientProfile> {
    return this.clients.profile(agency.id, session.user, id);
  }

  /** Names only, for whoever works with the client: they may ask someone there without the Clients page. */
  @Get(":id/members")
  members(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<ClientMember[]> {
    return this.clients.members(agency.id, session.user, id);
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
    return this.details.update(agency.id, session.user, id, input, actor);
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
    return this.details.saveNote(agency.id, session.user, id, input.body, actor);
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
    return this.details.delete(agency.id, session.user, id, input, actor);
  }
}
