import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  bulkDisconnect,
  connectionPolicyUpdate,
  staffConnectionQuery,
  type BulkDisconnect,
  type ConnectionPolicyUpdate,
  type StaffConnectionQuery,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { DirectorGuard } from "./director.guard";
import { DirectorService } from "./director.service";

@Controller("settings/connected-apps")
@UseGuards(DirectorGuard)
export class DirectorController {
  constructor(private readonly director: DirectorService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  policy(@CurrentAgency() agency: AgencyRow) {
    return this.director.policy(agency.id);
  }

  @Get("registration-status")
  @Header("Cache-Control", "no-store")
  registrationStatus(@CurrentAgency() agency: AgencyRow) {
    return this.director.registrationStatus(agency.id);
  }

  @Put()
  save(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(connectionPolicyUpdate)) update: ConnectionPolicyUpdate,
    @CurrentActor() actor: Actor,
  ) {
    return this.director.save(agency.id, update, actor);
  }

  @Get("connections")
  @Header("Cache-Control", "no-store")
  connections(
    @CurrentAgency() agency: AgencyRow,
    @Query(new ZodPipe(staffConnectionQuery)) query: StaffConnectionQuery,
  ) {
    return this.director.connections(agency.id, query);
  }

  @Delete("connections/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  disconnect(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ) {
    return this.director.disconnect(agency.id, id, actor);
  }

  @Post("disconnect")
  @HttpCode(HttpStatus.OK)
  disconnectMany(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(bulkDisconnect)) target: BulkDisconnect,
    @CurrentActor() actor: Actor,
  ) {
    return this.director.disconnectMany(agency.id, target, actor);
  }
}
