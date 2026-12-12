import { Controller, Get, Param, Res } from "@nestjs/common";
import type { PublicSlide } from "@cpsdesk/contracts";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyReply } from "fastify";
import { Public } from "../../../core/auth/auth.guard";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { SlidesService } from "./slides.service";

/** The sign-in page's slideshow, before anyone has signed in. */
@Controller("agency/slides")
@Public()
export class PublicSlidesController {
  constructor(private readonly slides: SlidesService) {}

  @Get()
  list(@CurrentAgency() agency: AgencyRow): Promise<{ items: PublicSlide[] }> {
    return this.slides.listPublic(agency.id);
  }

  /** The URL changes with the picture (?v= is its hash), so it caches for a year. */
  @Get(":id/image")
  async image(
    @CurrentAgency() agency: AgencyRow,
    @Param("id") id: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    const image = await this.slides.image(agency.id, id);
    void reply
      .header("content-type", image.contentType)
      .header("cache-control", "public, max-age=31536000, immutable")
      .header("etag", `"${image.sha256}"`)
      .header("content-security-policy", "default-src 'none'; sandbox");
    return image.content;
  }
}
