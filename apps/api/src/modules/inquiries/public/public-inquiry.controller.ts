import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { RouteConfig } from "@nestjs/platform-fastify";
import {
  publicLeadSchema,
  type PublicInquiry,
  type PublicLead,
  type PublicLeadReceipt,
} from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import { Public } from "../../../core/auth/auth.guard";
import { ZodPipe } from "../../../core/http/zod.pipe";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { PublicInquiryService } from "./public-inquiry.service";

/** The old portal's limit: ten answers a minute from one address, on top of the global limit. */
const PUBLIC_LEAD_RATE_LIMIT = { rateLimit: { max: 10, timeWindow: "1 minute" } };

/** An inquiry's link on the agency's own address: anyone holding it can answer. */
@Controller("public/inquiries")
@Public()
export class PublicInquiryController {
  constructor(private readonly inquiries: PublicInquiryService) {}

  @Get(":slug")
  view(@CurrentAgency() agency: AgencyRow, @Param("slug") slug: string): Promise<PublicInquiry> {
    return this.inquiries.view(agency, slug);
  }

  @Post(":slug/leads")
  @RouteConfig(PUBLIC_LEAD_RATE_LIMIT)
  @HttpCode(HttpStatus.CREATED)
  submit(
    @CurrentAgency() agency: AgencyRow,
    @Param("slug") slug: string,
    @Body(new ZodPipe(publicLeadSchema)) input: Required<PublicLead>,
  ): Promise<PublicLeadReceipt> {
    return this.inquiries.submit(agency, slug, input);
  }
}
