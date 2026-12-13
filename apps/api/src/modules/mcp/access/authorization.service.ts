import { Injectable } from "@nestjs/common";
import type { AgencyRow } from "@cpsdesk/db";
import type { FastifyRequest } from "fastify";
import { OAuthService } from "../../oauth/oauth.service";
import { registered } from "../../oauth/clients";
import { pilotScope } from "../../oauth/policy";
import { StaffRepository } from "../../oauth/staff.repository";
import type { StaffPrincipal } from "./principal";

@Injectable()
export class AuthorizationService {
  constructor(
    private oauth: OAuthService,
    private staff: StaffRepository,
  ) {}
  async resolve(agency: AgencyRow, req: FastifyRequest): Promise<StaffPrincipal | undefined> {
    const provider = await this.oauth.provider(agency, req);
    const bearer = /^Bearer ([\w.-]+)$/i.exec(req.headers.authorization ?? "")?.[1];
    if (!bearer) return;
    const token = await provider.AccessToken.find(bearer);
    if (
      !token ||
      !registered(token.clientId) ||
      token.aud !== this.oauth.resource ||
      token.scope !== pilotScope
    )
      return;
    const grant = await provider.Grant.find(token.grantId);
    if (
      !grant ||
      grant.clientId !== token.clientId ||
      grant.accountId !== token.accountId ||
      grant.getResourceScope(this.oauth.resource) !== pilotScope
    )
      return;
    const person = await this.staff.active(agency.id, token.accountId);
    if (person)
      return { agency: agency.name, displayName: person.name, capabilities: [pilotScope] };
  }
}
