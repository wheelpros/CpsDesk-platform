import { Injectable } from "@nestjs/common";
import { StaffRepository } from "../staff.repository";
import { lifetimeSeconds } from "../policy";
import { OAuthRedis, oauthKey } from "./oauth-redis";

@Injectable()
export class GrantBindings {
  constructor(
    private store: OAuthRedis,
    private staff: StaffRepository,
  ) {}
  async bind(agencyId: string, grantId: string, sessionId: string) {
    await this.store.client.set(
      oauthKey(agencyId, "binding", grantId),
      sessionId,
      "EX",
      lifetimeSeconds.RefreshToken,
    );
  }
  async eligible(agencyId: string, grantId: string, accountId: string) {
    const session = await this.store.client.get(oauthKey(agencyId, "binding", grantId));
    return !!session && this.staff.hasUnrevokedSession(agencyId, session, accountId);
  }
  async revoke(agencyId: string, id: string) {
    const results = await this.store.client
      .multi()
      .set(oauthKey(agencyId, "revoked", id), "1", "EX", lifetimeSeconds.RefreshToken)
      .del(oauthKey(agencyId, "Grant", id), oauthKey(agencyId, "binding", id))
      .exec();
    if (!results || results.some(([error]) => error)) throw new Error("Could not revoke grant");
  }
}
