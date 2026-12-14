import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Actor } from "@cpsdesk/db";
import { hashToken } from "../../../core/auth/tokens";
import { GrantsRepository } from "../../connected-apps/grants/grants.repository";
import { pilotConsent } from "../../connected-apps/grants/pilot-consent";
import { registry } from "../clients";
import { lifetimeSeconds, pilotScope } from "../policy";
import { OAuthRedis, oauthKey } from "./oauth-redis";

@Injectable()
export class GrantBindings {
  constructor(
    private store: OAuthRedis,
    private grants: GrantsRepository,
  ) {}
  async bind(
    agencyId: string,
    grantId: string,
    binding: { sessionId: string; applicationId: string },
    revision: number,
    actor: Actor,
  ) {
    const approval = {
      ...binding,
      providerHash: hashToken(grantId),
      expiresAt: new Date(Date.now() + lifetimeSeconds.RefreshToken * 1000),
      consent: { version: 1 as const, approved: { [pilotScope]: [] as [] } },
    };
    if (!(await this.grants.create(agencyId, approval, revision, actor)))
      throw new ForbiddenException();
  }

  async eligible(
    agencyId: string,
    grantId: string,
    identity: { accountId?: string; clientId?: string },
  ) {
    const client = registry.resolveClient(identity.clientId);
    if (!identity.accountId || !client) return false;
    const grant = await this.grants.active(agencyId, identity.accountId, hashToken(grantId));
    return (
      !!grant &&
      grant.applicationId === client.applicationId &&
      pilotConsent.safeParse(grant.consent).success
    );
  }

  async revoke(agencyId: string, id: string) {
    await this.grants.revoke(agencyId, hashToken(id));
    const results = await this.store.client
      .multi()
      .set(oauthKey(agencyId, "revoked", id), "1", "EX", lifetimeSeconds.RefreshToken)
      .del(oauthKey(agencyId, "Grant", id))
      .exec();
    if (!results || results.some(([error]) => error)) throw new Error("Could not revoke grant");
  }
}
