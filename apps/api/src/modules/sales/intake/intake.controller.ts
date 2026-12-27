import { Body, Controller, HttpCode, Post, UseGuards } from "@nestjs/common";
import { newDemoRequestSchema, type NewDemoRequest } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { ProtocolRoute } from "../../../core/http/protocol-route";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { DemoRequestsService } from "../requests/requests.service";
import { SalesDeskGuard } from "../sales-desk.guard";
import { IntakeKeyGuard } from "./intake-key.guard";

/**
 * Where the website's server hands over a filled-in form. Server to server
 * only: the key never reaches a browser, and keeping robots out of the form is
 * the website's part.
 */
@Controller("sales/intake")
@UseGuards(SalesDeskGuard, IntakeKeyGuard)
export class DemoRequestIntakeController {
  constructor(private readonly requests: DemoRequestsService) {}

  @Post()
  @ProtocolRoute()
  @HttpCode(204)
  receive(
    @CurrentAgency() agency: AgencyRow,
    @Body(new ZodPipe(newDemoRequestSchema)) request: NewDemoRequest,
  ): Promise<void> {
    return this.requests.receive(agency.id, request);
  }
}
