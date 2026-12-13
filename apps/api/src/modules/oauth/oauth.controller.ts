import { RouteConfig } from "@nestjs/platform-fastify";
import { Controller, Get, Post, Req, Res, BadRequestException } from "@nestjs/common";
import type { FastifyRequest, FastifyReply } from "fastify";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ProtocolRoute } from "../../core/http/protocol-route";
import { OAuthService } from "./oauth.service";
import { resumeCookie } from "./policy";

@Controller()
export class OAuthController {
  constructor(private oauth: OAuthService) {}

  @ProtocolRoute()
  @RouteConfig({ rateLimit: { max: 40, timeWindow: "1 minute" } })
  @Get(["oauth/authorize", "oauth/authorize/:uid"])
  authorize(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    return this.dispatch(agency, req, reply);
  }

  @ProtocolRoute()
  @RouteConfig({ rateLimit: { max: 60, timeWindow: "1 minute" } })
  @Post(["oauth/token", "oauth/revoke"])
  exchange(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    if (req.headers["content-type"]?.split(";")[0] !== "application/x-www-form-urlencoded")
      throw new BadRequestException();
    return this.dispatch(agency, req, reply);
  }

  private async dispatch(agency: AgencyRow, req: FastifyRequest, reply: FastifyReply) {
    const provider = await this.oauth.browserProvider(agency, req);
    req.raw.headers.cookie = (req.headers.cookie ?? "")
      .split(/; */)
      .filter((c) => c.startsWith(resumeCookie + "=") || c.startsWith(resumeCookie + ".sig="))
      .join("; ");
    reply.raw.setHeader("Cache-Control", "no-store");
    reply.raw.setHeader("Referrer-Policy", "no-referrer");
    if (req.method === "POST") Object.assign(req.raw, { body: req.body });
    reply.hijack();
    await provider.callback()(req.raw, reply.raw);
  }
}
