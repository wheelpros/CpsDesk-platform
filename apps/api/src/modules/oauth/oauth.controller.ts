import { RouteConfig } from "@nestjs/platform-fastify";
import { Controller, Get, Post, Req, Res, BadRequestException } from "@nestjs/common";
import type { FastifyRequest, FastifyReply } from "fastify";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ProtocolRoute } from "../../core/http/protocol-route";
import { PilotService } from "./pilot.service";
import { discoveryPaths } from "../mcp/pilot-http";

@Controller()
export class OAuthController {
  constructor(private pilot: PilotService) {}

  @ProtocolRoute()
  @Get(discoveryPaths)
  async discover(@CurrentAgency() agency: AgencyRow, @Req() req: FastifyRequest) {
    await this.pilot.provider(agency, req);
    const { issuer, resource } = this.pilot;
    if (req.url.split("?")[0] !== "/" + discoveryPaths[1])
      return {
        resource,
        authorization_servers: [issuer],
        scopes_supported: ["whoami"],
        bearer_methods_supported: ["header"],
      };
    return {
      issuer,
      authorization_endpoint: issuer + "/api/oauth/authorize",
      token_endpoint: issuer + "/api/oauth/token",
      revocation_endpoint: issuer + "/api/oauth/revoke",
      token_endpoint_auth_methods_supported: ["none"],
      revocation_endpoint_auth_methods_supported: ["none"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      response_types_supported: ["code"],
      scopes_supported: ["whoami"],
      code_challenge_methods_supported: ["S256"],
      authorization_response_iss_parameter_supported: true,
    };
  }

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
    const provider = await this.pilot.provider(agency, req);
    // The issuer is canonical even behind TLS termination. Never forward browser sessions to the provider.
    req.raw.headers["x-forwarded-host"] = new URL(this.pilot.issuer).host;
    req.raw.headers["x-forwarded-proto"] = "https";
    req.raw.headers.cookie = (req.headers.cookie ?? "")
      .split(/; */)
      .filter((c) => /^__Secure-cps_resume(?:\.sig)?=/.test(c))
      .join("; ");
    reply.raw.setHeader("Cache-Control", "no-store");
    reply.raw.setHeader("Referrer-Policy", "no-referrer");
    if (req.method === "POST") Object.assign(req.raw, { body: req.body });
    reply.hijack();
    await provider.callback()(req.raw, reply.raw);
  }
}
