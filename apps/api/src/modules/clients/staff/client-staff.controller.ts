import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import {
  addClientStaffSchema,
  type AddClientStaff,
  type ClientStaffTeam,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientStaffService } from "./client-staff.service";

/** The staff who work on a client. Which columns someone may change follows their role. */
@Controller("clients/:id/staff")
export class ClientStaffController {
  constructor(private readonly staff: ClientStaffService) {}

  @Get()
  @RequirePermission("clients.details")
  team(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
  ): Promise<ClientStaffTeam> {
    return this.staff.team(agency.id, session.user, id);
  }

  @Post()
  @RequirePermission("clients.details")
  @HttpCode(HttpStatus.OK)
  add(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(addClientStaffSchema)) input: AddClientStaff,
    @CurrentActor() actor: Actor,
  ): Promise<ClientStaffTeam> {
    return this.staff.add(agency.id, session.user, id, input.userId, actor);
  }

  @Delete(":userId")
  @RequirePermission("clients.details")
  remove(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Param("userId") userId: string,
    @CurrentActor() actor: Actor,
  ): Promise<ClientStaffTeam> {
    return this.staff.remove(agency.id, session.user, id, userId, actor);
  }
}
