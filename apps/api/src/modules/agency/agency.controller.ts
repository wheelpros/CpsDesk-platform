import { Controller, Get, NotFoundException, Query, Req, Res } from "@nestjs/common";
import type { Agency, MovedAgency } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { Public } from "../../core/auth/auth.guard";
import type { ApiRequest } from "../../core/http/api-request";
import { CurrentAgency, NoTenant } from "../../core/tenancy/tenant.guard";
import { AgencyService } from "./agency.service";

/** The public face of the agency this host belongs to: what the shell brands itself with. */
@Controller("agency")
@Public()
export class AgencyController {
  constructor(private readonly agencies: AgencyService) {}

  @Get()
  current(@CurrentAgency() agency: AgencyRow): Promise<Agency> {
    return this.agencies.publicProfile(agency);
  }

  /** For a page opened on an agency's old address, whose host no longer names an agency. */
  @Get("moved")
  @NoTenant()
  async moved(@Req() request: ApiRequest): Promise<MovedAgency> {
    const moved = await this.agencies.movedFrom(request.host);
    if (!moved) throw new NotFoundException("Not found");
    return moved;
  }

  /**
   * The logo's URL carries its content hash (?v=), so the browser may keep it
   * for a year; a new logo gets a new URL.
   */
  @Get("logo")
  async logo(
    @CurrentAgency() agency: AgencyRow,
    @Query("variant") variant: string | undefined,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    const logo = await this.agencies.logo(agency.id, variant === "dark" ? "dark" : "light");
    if (!logo) throw new NotFoundException("Not found");
    void reply
      .header("content-type", logo.contentType)
      .header("cache-control", "public, max-age=31536000, immutable")
      .header("etag", `"${logo.sha256}"`)
      .header("content-security-policy", "default-src 'none'; sandbox");
    return logo.content;
  }
}
