import { Controller, Get, Post, Req, Res } from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ProtocolRoute } from "../../core/http/protocol-route";
import { OAuthService } from "../oauth/oauth.service";
import { protectedMetadata } from "../oauth/discovery/discovery";
import { AuthorizationService } from "./access/authorization.service";
import { McpService } from "./mcp.service";
import { serveMcp } from "./transport/streamable-http";

@Controller("mcp")
export class McpController {
  constructor(
    private oauth: OAuthService,
    private access: AuthorizationService,
    private mcp: McpService,
  ) {}
  @ProtocolRoute()
  @Get()
  async stream(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    this.oauth.checkHost(agency, req);
    return reply.code(405).header("Allow", "POST").send();
  }

  @ProtocolRoute()
  @Post()
  async call(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    reply.header("cache-control", "no-store");
    const principal = await this.access.resolve(agency, req);
    if (!principal) {
      const metadata = this.oauth.issuer + "/" + protectedMetadata;
      return reply
        .code(401)
        .header("www-authenticate", `Bearer resource_metadata="${metadata}"`)
        .send();
    }
    return serveMcp(req, reply, {
      resource: this.oauth.resource,
      handler: this.mcp.handler(principal),
    });
  }
}
