import { PilotTraffic } from "../traffic";
import { Controller, Get, Req } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import type { AgencyRow } from "@cpsdesk/db";
import { CurrentAgency } from "../../../core/tenancy/tenant.guard";
import { ProtocolRoute } from "../../../core/http/protocol-route";
import { AccessCatalog } from "../access-catalog";
import { OAuthService } from "../oauth.service";
import { resourceDocument, serverDocument, resourcePaths, serverMetadata } from "./discovery";

@Controller()
export class DiscoveryController {
  constructor(
    private oauth: OAuthService,
    private readonly catalog: AccessCatalog,
  ) {}
  @PilotTraffic("discovery")
  @ProtocolRoute()
  @Get(resourcePaths)
  resource(@CurrentAgency() agency: AgencyRow, @Req() req: FastifyRequest) {
    this.oauth.checkHost(agency, req);
    return resourceDocument(
      this.oauth.issuer(agency),
      this.oauth.resource(agency),
      this.catalog.scope(),
    );
  }
  @PilotTraffic("discovery")
  @ProtocolRoute()
  @Get(serverMetadata)
  server(@CurrentAgency() agency: AgencyRow, @Req() req: FastifyRequest) {
    this.oauth.checkHost(agency, req);
    return serverDocument(this.oauth.issuer(agency), this.catalog.scope(), this.oauth.cimdEnabled);
  }
}
