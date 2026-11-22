import { Controller, Get, NotFoundException, Query, Res } from "@nestjs/common";
import type { Agency } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { Public } from "../../core/auth/auth.guard";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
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
