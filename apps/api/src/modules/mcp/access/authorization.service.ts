import { Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyRequest } from "fastify";
import { OAuthService } from "../../oauth/oauth.service";
import { ClientsRepository } from "../../oauth/registrations/clients.repository";
import { pilotScope } from "../../oauth/policy";
import { StaffRepository } from "../../oauth/staff.repository";
import type { StaffPrincipal } from "./principal";

@Injectable()
export class AuthorizationService {
  constructor(
    private oauth: OAuthService,
    private readonly clients: ClientsRepository,
    private staff: StaffRepository,
  ) {}
  async resolve(agency: AgencyRow, req: FastifyRequest): Promise<StaffPrincipal | undefined> {
    const token = await this.verifiedToken(agency, req);
    if (!token) return;
    const person = await this.staff.active(agency.id, token.accountId);
    if (!person) return;
    return {
      source: "mcp",
      agencyId: agency.id,
      userId: token.accountId,
      grantId: token.grantId,
      applicationId: token.applicationId,
      requestId: req.id,
      agency: agency.name,
      displayName: person.name,
      capabilities: [pilotScope],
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
    if (
      !token ||
      !client ||
      token.aud !== this.oauth.resource(agency) ||
      token.scope !== pilotScope
    )
      return;
    const grant = await provider.Grant.find(token.grantId);
    if (
      !grant ||
      grant.clientId !== client.clientId ||
      grant.accountId !== token.accountId ||
      grant.getResourceScope(this.oauth.resource(agency)) !== pilotScope
    )
      return;
    return {
      applicationId: client.applicationId,
      accountId: token.accountId,
      grantId: token.grantId,
    };
  }
}
