import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import {
  changeStaffEmailSchema,
  setStaffActiveSchema,
  staffHoldingsQuerySchema,
  type ChangeStaffEmail,
  type SetStaffActive,
  type StaffHoldings,
  type StaffHoldingsQuery,
  type StaffMember,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { StaffEmail } from "./email/staff-email.service";
import { StaffLeaving } from "./handover/staff-leaving.service";
import { StaffInvitations } from "./invitations/staff-invitations.service";

/** One staff member's account: their access, their invitation and their email. */
@Controller("settings/staff/:id")
@RequirePermission("staff.manage")
export class StaffAccountsController {
  constructor(
    private readonly leaving: StaffLeaving,
    private readonly invitations: StaffInvitations,
    private readonly emails: StaffEmail,
  ) {}

  /** What they hold, and with `to`, what that person could take over. */
  @Get("holdings")
  holdings(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Query(new ZodPipe(staffHoldingsQuerySchema)) { to }: StaffHoldingsQuery,
  ): Promise<StaffHoldings> {
    return this.leaving.holdings(agency.id, session.user.id, id, to);
  }

  @Put("active")
  setActive(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(setStaffActiveSchema)) input: SetStaffActive,
    @CurrentActor() actor: Actor,
  ): Promise<StaffMember> {
    return this.leaving.setActive(agency, session.user, id, input, actor);
  }

  @Post("invitation")
  @HttpCode(HttpStatus.NO_CONTENT)
  resendInvitation(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.invitations.resend(agency, session.user, id, actor);
  }

  @Delete("invitation")
  @HttpCode(HttpStatus.NO_CONTENT)
  cancelInvitation(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.invitations.cancel(agency.id, session.user.id, id, actor);
  }

  @Put("email")
  changeEmail(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @Body(new ZodPipe(changeStaffEmailSchema)) { email }: ChangeStaffEmail,
    @CurrentActor() actor: Actor,
  ): Promise<StaffMember> {
    return this.emails.change(agency, session.user, id, email, actor);
  }

  /** Withdraws a change that still waits to be confirmed. */
  @Delete("email")
  cancelEmailChange(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<StaffMember> {
    return this.emails.cancel(agency.id, session.user.id, id, actor);
  }
}
