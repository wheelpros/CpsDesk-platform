import { PilotTraffic } from "../oauth/traffic";
import {
  Controller,
  ForbiddenException,
  NotFoundException,
  Get,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentAgency } from "../../core/tenancy/tenant.guard";
import { ProtocolRoute } from "../../core/http/protocol-route";
import { OAuthService } from "../oauth/oauth.service";
import { AccessCatalog } from "../oauth/access-catalog";
import { protectedMetadata } from "../oauth/discovery/discovery";
import { AuthorizationService } from "./access/authorization.service";
import { CallService } from "./transport/call.service";

@Controller("mcp")
export class McpController {
  constructor(
    private oauth: OAuthService,
    private access: AuthorizationService,
    private calls: CallService,
    private readonly catalog: AccessCatalog,
  ) {}
  @PilotTraffic("mcp")
  @ProtocolRoute()
  @Get()
  async stream(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    this.oauth.checkHost(agency, req, true);
    return reply.code(405).header("Allow", "POST").send();
  }

  @PilotTraffic("mcp")
  @ProtocolRoute()
  @Post()
  async call(
    @CurrentAgency() agency: AgencyRow,
    @Req() req: FastifyRequest,
    @Res() reply: FastifyReply,
  ) {
    reply.header("cache-control", "no-store");
    const principal = await this.access.resolve(agency, req).catch(async (error: unknown) => {
      if (error instanceof NotFoundException) throw error;
      await this.calls.rejected(
        agency.id,
        req,
        error instanceof ForbiddenException ? "denied" : "failed",
      );
      throw error;
    });
    if (!principal) {
      await this.calls.rejected(agency.id, req, "denied");
      const metadata = this.oauth.issuer(agency) + "/" + protectedMetadata;
      return reply
        .code(401)
        .header(
          "www-authenticate",
          `Bearer resource_metadata="${metadata}", scope="${this.catalog.scope()}"`,
        )
        .send();
    }
    return this.calls.serve(req, reply, {
      resource: this.oauth.resource(agency),
      principal,
    });
  }
}
