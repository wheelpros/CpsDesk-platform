import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put } from "@nestjs/common";
import { setTimeZoneSchema, type AgencyTimeZone, type SetTimeZone } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { TimeZoneService } from "./time-zone.service";

@Controller("settings/time-zone")
@RequirePermission("settings.manage")
export class TimeZoneController {
  constructor(private readonly zones: TimeZoneService) {}

  @Get()
  current(@CurrentAgency() agency: AgencyRow): Promise<AgencyTimeZone> {
    return this.zones.current(agency.id);
  }

  @Put()
  choose(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(setTimeZoneSchema)) input: SetTimeZone,
    @CurrentActor() actor: Actor,
  ): Promise<AgencyTimeZone> {
    return this.zones.choose(agency.id, input.timeZone, actor);
  }

  /** The zone of the Director's browser; counts only until one is settled. */
  @Post("detected")
  @HttpCode(HttpStatus.OK)
  detect(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(setTimeZoneSchema)) input: SetTimeZone,
    @CurrentActor() actor: Actor,
  ): Promise<AgencyTimeZone> {
    return this.zones.detect(agency.id, input.timeZone, actor);
  }
}
