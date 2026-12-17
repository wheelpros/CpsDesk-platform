import { ForbiddenException, Injectable } from "@nestjs/common";
import type { Actor } from "@cpsdesk/db";
import { hashToken } from "../../../core/auth/tokens";
import { GrantsRepository } from "../../connected-apps/grants/grants.repository";
import type { StoredConsent } from "../../connected-apps/grants/stored-consent";
import type { ClientIdentity } from "../registrations/registration";
import { lifetimeSeconds } from "../policy";
import { OAuthRedis, oauthKey } from "./oauth-redis";

@Injectable()
export class GrantBindings {
  private readonly revocations = new Map<string, Promise<void>>();

  constructor(
    private store: OAuthRedis,
    private grants: GrantsRepository,
  ) {}
  async bind(
    agencyId: string,
    grantId: string,
    binding: {
      sessionId: string;
      accountId: string;
      client: ClientIdentity;
      consent: StoredConsent;
    },
    revision: number,
    actor: Actor,
  ) {
    const approval = {
      ...binding,
      providerHash: hashToken(grantId),
      expiresAt: new Date(Date.now() + lifetimeSeconds.RefreshToken * 1000),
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

  // The provider calls each token model in parallel. Share only outstanding work.
  revoke(agencyId: string, id: string) {
    const grantKey = oauthKey(agencyId, "Grant", id);
    const existing = this.revocations.get(grantKey);
    if (existing) return existing;
    const pending = this.revokeFamily(agencyId, id, grantKey).finally(() => {
      this.revocations.delete(grantKey);
    });
    this.revocations.set(grantKey, pending);
    return pending;
  }

  private async revokeFamily(agencyId: string, id: string, grantKey: string) {
    try {
      await this.grants.revoke(agencyId, hashToken(id));
    } catch (error) {
      // Deny bearer use and refresh even when the audit transaction rolled back.
      // Keep the token-to-family lookup for another authenticated revocation attempt.
      await this.store.client.del(grantKey);
      throw error;
    }
    const results = await this.store.client
      .multi()
      .set(oauthKey(agencyId, "revoked", id), "1", "EX", lifetimeSeconds.RefreshToken)
      .del(grantKey)
      .exec();
    if (!results || results.some(([error]) => error)) throw new Error("Could not revoke grant");
  }
}
