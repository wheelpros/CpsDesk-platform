import { Controller, Get, Query } from "@nestjs/common";
import { teamWorkQuerySchema, type TeamWork, type TeamWorkQuery } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { TeamWorkService } from "./team-work.service";

@Controller("dashboard/team-work")
export class TeamWorkController {
  constructor(private readonly work: TeamWorkService) {}

  @Get()
  team(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(teamWorkQuerySchema)) query: TeamWorkQuery,
  ): Promise<TeamWork> {
    return this.work.team(agency, session.user, query);
  }
}
