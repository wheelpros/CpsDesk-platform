import { switchedOn } from "./mcp-switches";
import { createHmac } from "node:crypto";
import { Inject, Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyRequest } from "fastify";
import { APP_CONFIG, type AppConfig } from "../../config";
import { AccessCatalog } from "./access-catalog";
import { StaffRepository } from "./staff.repository";
import { ClientsRepository } from "./registrations/clients.repository";
import { CimdService } from "./cimd/cimd.service";
import { createIssuer } from "./provider/issuer";
import { GrantBindings } from "./provider/grant-bindings";
import { OAuthRedis } from "./provider/oauth-redis";

@Injectable()
export class OAuthService {
  private readonly providers = new Map<string, ReturnType<typeof createIssuer>>();
  constructor(
    @Inject(APP_CONFIG) private config: AppConfig,
    private store: OAuthRedis,
    private staff: StaffRepository,
    private bindings: GrantBindings,
    private clients: ClientsRepository,
    private cimd: CimdService,
    private readonly catalog: AccessCatalog,
  ) {}
  get cimdEnabled() {
    return !!(this.config.MCP_PILOT && this.config.MCP_OAUTH_CIMD);
  }
  get gatewayEnabled() {
    return switchedOn(this.config, "MCP_GATEWAY");
  }
  issuer(agency: AgencyRow) {
    return "https://" + agency.subdomain + "." + this.config.BASE_DOMAIN;
  }
  resource(agency: AgencyRow) {
    return this.issuer(agency) + "/api/mcp";
  }
  checkHost(agency: AgencyRow, req: FastifyRequest, enforceOrigin = req.method !== "GET") {
    const enabled = this.config.MCP_AGENCIES ?? ["demo"];
    if (
      !enabled.includes(agency.subdomain) ||
      "https://" + req.host.toLowerCase() !== this.issuer(agency)
    )
      throw new NotFoundException("Not found");
    if (
      req.headers.origin !== undefined &&
      req.headers.origin !== this.issuer(agency) &&
      enforceOrigin
    )
      throw new ForbiddenException();
  }
  provider(agency: AgencyRow, req: FastifyRequest) {
    this.checkHost(agency, req);
    const key = agency.id + ":" + agency.subdomain;
    const cached = this.providers.get(key);
    if (cached) return cached;
    const provider = createIssuer(this.store.client, {
      agencyId: agency.id,
      issuer: this.issuer(agency),
      resource: this.resource(agency),
      scope: this.catalog.scope(),
      secret: createHmac("sha256", this.config.MCP_COOKIE_SECRET!).update(key).digest("base64url"),
      staff: this.staff,
      bindings: this.bindings,
      clients: this.clients,
      cimd: this.cimdEnabled ? this.cimd : undefined,
    });
    this.providers.set(key, provider);
    provider.catch(() => {
      this.providers.delete(key);
    });
    return provider;
  }
  // oidc-provider sees the configured HTTPS origin even behind TLS termination.
  browserProvider(agency: AgencyRow, req: FastifyRequest) {
    const provider = this.provider(agency, req);
    req.raw.headers["x-forwarded-host"] = new URL(this.issuer(agency)).host;
    req.raw.headers["x-forwarded-proto"] = "https";
    return provider;
  }
}
