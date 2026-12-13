import { Body, Controller, Get, Put, Query } from "@nestjs/common";
import {
  openTimesQuerySchema,
  saveAvailabilitySchema,
  type Availability,
  type OpenTimes,
  type OpenTimesQuery,
  type SaveAvailability,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { CurrentSession } from "../../../core/auth/auth.guard";
import type { ActiveSession } from "../../../core/auth/sessions/session.service";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { AvailabilityService } from "./availability.service";

/** Declared before the meetings controller, so these paths never read as a meeting id. */
@Controller("meetings")
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Get("availability")
  mine(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
  ): Promise<Availability> {
    return this.availability.mine(agency, session.user);
  }

  @Put("availability")
  save(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Body(new ZodPipe(saveAvailabilitySchema)) input: SaveAvailability,
    @CurrentActor() actor: Actor,
  ): Promise<Availability> {
    return this.availability.save(agency, session.user, input, actor);
  }

  @Get("open-times")
  openTimes(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() session: ActiveSession,
    @Query(new ZodPipe(openTimesQuerySchema)) query: OpenTimesQuery,
  ): Promise<OpenTimes> {
    return this.availability.openTimesOf(agency, session.user, query);
  }
}
