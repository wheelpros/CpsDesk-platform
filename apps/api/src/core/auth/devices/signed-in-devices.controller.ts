import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Query } from "@nestjs/common";
import { devicePageQuerySchema, type DevicePageQuery } from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../audit/current-actor";
import { ZodPipe } from "../../http/zod.pipe";
import { CurrentAgency } from "../../tenancy/tenant.guard";
import { CurrentSession } from "../auth.guard";
import type { ActiveSession } from "../sessions/session.service";
import { SignedInDevicesService } from "./signed-in-devices.service";

/** Your own signed-in devices, and signing one of them out. */
@Controller("me/devices")
export class SignedInDevicesController {
  constructor(private readonly devices: SignedInDevicesService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
    @Query(new ZodPipe(devicePageQuerySchema)) query: DevicePageQuery,
  ) {
    return this.devices.page(agency.id, auth, query.page);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  signOut(
    @CurrentAgency() agency: AgencyRow,
    @CurrentSession() auth: ActiveSession,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.devices.signOut(agency.id, auth, id, actor);
  }
}
