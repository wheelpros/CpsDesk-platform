import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from "@nestjs/common";
import {
  createDemoLinkSchema,
  extendDemoLinkSchema,
  pageQuerySchema,
  type CreateDemoLink,
  type DemoLink,
  type DemoLinkList,
  type ExtendDemoLink,
  type MadeDemoLink,
  type PageQuery,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { DemoLinksService } from "./links.service";

/** Settings > Demo links. Only on the main demo; a 404 everywhere else. */
@Controller("demo/links")
@RequirePermission("settings.manage")
export class DemoLinksController {
  constructor(private readonly links: DemoLinksService) {}

  @Get()
  list(
    @CurrentAgency() agency: AgencyRow,
    @Query(new ZodPipe(pageQuerySchema)) { page }: PageQuery,
  ): Promise<DemoLinkList> {
    return this.links.list(agency, page);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(createDemoLinkSchema)) input: CreateDemoLink,
    @CurrentActor() actor: Actor,
  ): Promise<MadeDemoLink> {
    return this.links.create(agency, input, actor);
  }

  @Post(":id/extend")
  @HttpCode(200)
  extend(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Body(new ZodPipe(extendDemoLinkSchema)) { days }: ExtendDemoLink,
    @CurrentActor() actor: Actor,
  ): Promise<DemoLink> {
    return this.links.extend(agency, id, days, actor);
  }

  @Post(":id/stop")
  @HttpCode(200)
  stop(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<DemoLink> {
    return this.links.stop(agency, id, actor);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.links.remove(agency, id, actor);
  }
}
