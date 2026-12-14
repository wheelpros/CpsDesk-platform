import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Actor } from "@cpsdesk/db";
import { hashToken } from "../../../core/auth/tokens";
import { GrantsRepository } from "../../connected-apps/grants/grants.repository";
import type { ClientIdentity } from "../registrations/registration";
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
    binding: { sessionId: string; accountId: string; client: ClientIdentity },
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
    const { accountId, clientId } = identity;
    if (!accountId || !clientId) return false;
    return this.grants.eligible(agencyId, {
      accountId,
      clientId,
      providerHash: hashToken(grantId),
    });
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
