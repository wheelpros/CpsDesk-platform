import { Inject, Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyRequest } from "fastify";
import { APP_CONFIG, type AppConfig } from "../../config";
import { StaffRepository } from "./staff.repository";
import { createIssuer } from "./provider/issuer";
import { GrantBindings } from "./provider/grant-bindings";
import { OAuthRedis } from "./provider/oauth-redis";

@Injectable()
export class OAuthService {
  readonly issuer: string;
  readonly resource: string;
  private current?: { id: string; provider: ReturnType<typeof createIssuer> };
  constructor(
    @Inject(APP_CONFIG) private config: AppConfig,
    private store: OAuthRedis,
    private staff: StaffRepository,
    private bindings: GrantBindings,
  ) {
    this.issuer = "https://demo." + config.BASE_DOMAIN;
    this.resource = this.issuer + "/api/mcp";
  }
  checkHost(agency: AgencyRow, req: FastifyRequest) {
    if (agency.subdomain !== "demo" || "https://" + req.host.toLowerCase() !== this.issuer)
      throw new NotFoundException("Not found");
    if (
      req.headers.origin !== undefined &&
      req.headers.origin !== this.issuer &&
      req.method !== "GET"
    )
      throw new ForbiddenException();
  }
  provider(agency: AgencyRow, req: FastifyRequest) {
    this.checkHost(agency, req);
    if (this.current?.id === agency.id) return this.current.provider;
    const provider = createIssuer(this.store.client, {
      agencyId: agency.id,
      issuer: this.issuer,
      resource: this.resource,
      secret: this.config.MCP_COOKIE_SECRET!,
      staff: this.staff,
      bindings: this.bindings,
    });
    this.current = { id: agency.id, provider };
    provider.catch(() => {
      if (this.current?.provider === provider) this.current = undefined;
    });
    return provider;
  }
  // oidc-provider sees the configured HTTPS origin even behind TLS termination.
  browserProvider(agency: AgencyRow, req: FastifyRequest) {
    const provider = this.provider(agency, req);
    req.raw.headers["x-forwarded-host"] = new URL(this.issuer).host;
    req.raw.headers["x-forwarded-proto"] = "https";
    return provider;
  }
}
