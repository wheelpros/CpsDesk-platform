import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { inviteTeammateSchema, type InviteTeammate, type MyTeam } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ClientTeamService } from "../../clients/team/client-team.service";

/** A client's own team: everyone reads it, the owner changes it. */
@Controller("me/team")
export class MyTeamController {
  constructor(private readonly teams: ClientTeamService) {}

  @Get()
  team(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<MyTeam> {
    return this.teams.team(agency.id, session.user);
  }

  @Post("invites")
  @HttpCode(HttpStatus.OK)
  invite(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(inviteTeammateSchema)) input: InviteTeammate,
    @CurrentActor() actor: Actor,
  ): Promise<MyTeam> {
    return this.teams.invite(agency, session.user, input.email, actor);
  }

  @Post("invites/:id/resend")
  @HttpCode(HttpStatus.OK)
  resend(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<MyTeam> {
    return this.teams.resend(agency, session.user, id, actor);
  }

  @Delete("invites/:id")
  revoke(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<MyTeam> {
    return this.teams.revoke(agency.id, session.user, id, actor);
  }

  @Delete(":personId")
  remove(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Param("personId") personId: string,
    @CurrentActor() actor: Actor,
  ): Promise<MyTeam> {
    return this.teams.remove(agency.id, session.user, personId, actor);
  }
}
