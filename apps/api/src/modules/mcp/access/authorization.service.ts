import { Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyRequest } from "fastify";
import { OAuthService } from "../../oauth/oauth.service";
import { ClientsRepository } from "../../oauth/registrations/clients.repository";
import { hashToken } from "../../../core/auth/tokens";
import { StaffAccessService } from "../../connected-apps/access/staff-access.service";
import { GrantsRepository } from "../../connected-apps/grants/grants.repository";
import { AccessCatalog } from "../../oauth/access-catalog";
import { StaffRepository } from "../../oauth/staff.repository";
import type { StaffPrincipal } from "./principal";

@Injectable()
export class AuthorizationService {
  constructor(
    private oauth: OAuthService,
    private readonly clients: ClientsRepository,
    private staff: StaffRepository,
    private readonly catalog: AccessCatalog,
    private readonly grants: GrantsRepository,
    private readonly access: StaffAccessService,
  ) {}
  async resolve(agency: AgencyRow, req: FastifyRequest): Promise<StaffPrincipal | undefined> {
    const token = await this.verifiedToken(agency, req);
    if (!token) return;
    const person = await this.staff.account(agency.id, token.accountId);
    if (!person) return;
    const limits = await this.grants.limits(agency.id, {
      accountId: token.accountId,
      providerHash: hashToken(token.grantId),
    });
    if (!limits || person.clientAccountId !== (limits.clientAccountId ?? null)) return;
    const company = limits.clientAccountId ? { clientAccountId: limits.clientAccountId } : {};
    const access = await this.access.discover({
      agencyId: agency.id,
      userId: token.accountId,
      ...company,
      allowed: token.carried.filter((scope) => limits.allowed.includes(scope)),
      approved: limits.approved,
    });
    return {
      source: "mcp",
      agencyId: agency.id,
      userId: token.accountId,
      ...company,
      grantId: token.grantId,
      applicationId: token.applicationId,
      requestId: req.id,
      agency: agency.name,
      timeZone: agency.timeZone,
      defaultLocale: agency.defaultLocale,
      displayName: person.name,
      directorFor: (area) =>
        person.role === "director" && !!limits.approved[area]?.includes("role.director"),
      access,
    };
  }

  private async verifiedToken(agency: AgencyRow, req: FastifyRequest) {
    const bearer = /^Bearer ([\w.-]+)$/i.exec(req.headers.authorization ?? "")?.[1];
    if (!bearer) {
      this.oauth.checkHost(agency, req);
      return;
    }
    const provider = await this.oauth.provider(agency, req);
    const token = await provider.AccessToken.find(bearer);
    const client = await this.clients.resolveClient(agency.id, token?.clientId);
    const carried = this.catalog.carried(token?.scope);
    if (!token || !client || !carried || token.aud !== this.oauth.resource(agency)) return;
    const grant = await provider.Grant.find(token.grantId);
    if (
      !grant ||
      grant.clientId !== client.clientId ||
      grant.accountId !== token.accountId ||
      !this.catalog.carried(grant.getResourceScope(this.oauth.resource(agency)))
    )
      return;
    return {
      applicationId: client.applicationId,
      accountId: token.accountId,
      grantId: token.grantId,
      carried,
    };
  }
}
