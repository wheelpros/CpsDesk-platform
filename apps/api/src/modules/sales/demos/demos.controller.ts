import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  createDemoSchema,
  demoLinksQuerySchema,
  extendDemoLinkSchema,
  type CreateDemo,
  type DemoLink,
  type DemoLinkList,
  type DemoLinksQuery,
  type ExtendDemoLink,
  type SavedDemoLink,
  type SentDemo,
} from "@cpsdesk/contracts";
import type { Actor, AgencyRow } from "@cpsdesk/db";
import { CurrentActor } from "../../../core/audit/current-actor";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { RequirePermission } from "../../../core/permissions/permission.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { SalesDeskGuard } from "../sales-desk.guard";
import { DemosService } from "./demos.service";

/** The Demo links page. */
@Controller("sales/demos")
@RequirePermission("settings.manage")
@UseGuards(SalesDeskGuard)
export class DemosController {
  constructor(private readonly demos: DemosService) {}

  @Get()
  list(@Query(new ZodPipe(demoLinksQuerySchema)) query: DemoLinksQuery): Promise<DemoLinkList> {
    return this.demos.list(query);
  }

  @Post()
  create(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(createDemoSchema)) input: CreateDemo,
    @CurrentActor() actor: Actor,
  ): Promise<SentDemo> {
    return this.demos.create(agency.id, input, actor);
  }

  @Get(":id/link")
  savedLink(@CurrentAgency() agency: AgencyRow, @Param("id") id: string): Promise<SavedDemoLink> {
    return this.demos.savedLink(agency.id, id);
  }

  @Post(":id/email")
  @HttpCode(204)
  email(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.demos.email(agency, id, actor);
  }

  @Post(":id/extend")
  @HttpCode(200)
  extend(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Body(new ZodPipe(extendDemoLinkSchema)) { days }: ExtendDemoLink,
    @CurrentActor() actor: Actor,
  ): Promise<DemoLink> {
    return this.demos.extend(agency.id, id, days, actor);
  }

  @Post(":id/stop")
  @HttpCode(200)
  stop(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<DemoLink> {
    return this.demos.stop(agency.id, id, actor);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @CurrentActor() actor: Actor,
  ): Promise<void> {
    return this.demos.remove(agency.id, id, actor);
  }
}
