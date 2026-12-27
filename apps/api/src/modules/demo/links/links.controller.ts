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
  createDemoLinkSchema,
  demoLinksQuerySchema,
  extendDemoLinkSchema,
  type CreateDemoLink,
  type DemoLink,
  type DemoLinkList,
  type DemoLinksQuery,
  type ExtendDemoLink,
  type MadeDemoLink,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { ProtocolRoute } from "../../../core/http/protocol-route";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { DemoLinksService } from "./links.service";
import { SalesDeskKeyGuard } from "./sales-desk-key.guard";

/** Server to server: the sales desk runs the private demos from its own pages. No session opens these. */
@Controller("demo/links")
@UseGuards(SalesDeskKeyGuard)
export class DemoLinksController {
  constructor(private readonly links: DemoLinksService) {}

  @Get()
  @ProtocolRoute()
  list(
    @CurrentAgency() agency: AgencyRow,
    @Query(new ZodPipe(demoLinksQuerySchema)) query: DemoLinksQuery,
  ): Promise<DemoLinkList> {
    return this.links.list(agency.id, query);
  }

  @Post()
  @ProtocolRoute()
  create(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(createDemoLinkSchema)) input: CreateDemoLink,
  ): Promise<MadeDemoLink> {
    return this.links.create(agency, input);
  }

  @Post(":id/extend")
  @ProtocolRoute()
  @HttpCode(200)
  extend(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Body(new ZodPipe(extendDemoLinkSchema)) { days }: ExtendDemoLink,
  ): Promise<DemoLink> {
    return this.links.extend(agency.id, id, days);
  }

  @Post(":id/stop")
  @ProtocolRoute()
  @HttpCode(200)
  stop(@CurrentAgency() agency: AgencyRow, @Param("id") id: string): Promise<DemoLink> {
    return this.links.stop(agency.id, id);
  }

  @Delete(":id")
  @ProtocolRoute()
  @HttpCode(204)
  remove(@CurrentAgency() agency: AgencyRow, @Param("id") id: string): Promise<void> {
    return this.links.remove(agency.id, id);
  }
}
