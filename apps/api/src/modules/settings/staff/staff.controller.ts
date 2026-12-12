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
} from "@nestjs/common";
import {
  inviteStaffSchema,
  setStaffActiveSchema,
  staffQuerySchema,
  updateStaffSchema,
  type CreatedStaff,
  type InviteStaff,
  type SetStaffActive,
  type StaffFormOptions,
  type StaffMember,
  type StaffPage,
  type StaffQuery,
  type UpdateStaff,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { StaffService } from "./staff.service";

@Controller("settings/staff")
@RequirePermission("staff.manage")
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(staffQuerySchema)) query: StaffQuery,
  ): Promise<StaffPage> {
    return this.staff.page(agency.id, session.user.id, query);
  }

  @Get("options")
  options(@CurrentAgency() agency: AgencyRow): Promise<StaffFormOptions> {
    return this.staff.options(agency.id);
  }

  @Post()
  invite(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(inviteStaffSchema)) input: InviteStaff,
    @CurrentActor() actor: Actor,
  ): Promise<CreatedStaff> {
    return this.staff.invite(agency, session.user, input, actor);
  }

  @Put(":id")
  update(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(updateStaffSchema)) input: UpdateStaff,
    @CurrentActor() actor: Actor,
  ): Promise<StaffMember> {
    return this.staff.update(agency.id, session.user.id, id, input, actor);
  }

  @Put(":id/active")
  setActive(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(setStaffActiveSchema)) input: SetStaffActive,
    @CurrentActor() actor: Actor,
  ): Promise<StaffMember> {
    return this.staff.setActive(agency.id, session.user.id, id, input.active, actor);
  }

  @Post(":id/invitation")
  @HttpCode(HttpStatus.NO_CONTENT)
  resendInvitation(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.staff.resendInvitation(agency, session.user, id, actor);
  }
}
