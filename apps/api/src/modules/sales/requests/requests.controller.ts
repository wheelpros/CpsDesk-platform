import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  demoRequestNoteSchema,
  demoRequestsQuerySchema,
  demoRequestStatusSchema,
  type DemoRequest,
  type DemoRequestNote,
  type DemoRequestPage,
  type DemoRequestsQuery,
  type DemoRequestStatusChange,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { SalesDeskGuard } from "../sales-desk.guard";
import { DemoRequestsService } from "./requests.service";

/** The Demo requests page. */
@Controller("sales/requests")
@RequirePermission("settings.manage")
@UseGuards(SalesDeskGuard)
export class DemoRequestsController {
  constructor(private readonly requests: DemoRequestsService) {}

  @Get()
  page(
    @CurrentAgency() agency: AgencyRow,
    @Query(new ZodPipe(demoRequestsQuerySchema)) query: DemoRequestsQuery,
  ): Promise<DemoRequestPage> {
    return this.requests.page(agency.id, query);
  }

  @Post(":id/status")
  @HttpCode(200)
  setStatus(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Body(new ZodPipe(demoRequestStatusSchema)) { status }: DemoRequestStatusChange,
    @CurrentActor() actor: Actor,
  ): Promise<DemoRequest> {
    return this.requests.setStatus(agency.id, id, status, actor);
  }

  @Put(":id/note")
  saveNote(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Body(new ZodPipe(demoRequestNoteSchema)) { note }: DemoRequestNote,
  ): Promise<DemoRequest> {
    return this.requests.saveNote(agency.id, id, note);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.requests.remove(agency.id, id, actor);
  }
}
