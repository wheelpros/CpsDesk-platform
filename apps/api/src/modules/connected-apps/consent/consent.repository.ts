import { Injectable } from "@nestjs/common";
import { hashToken, newToken } from "../../../core/auth/tokens";
import type { ClientIdentity } from "../../oauth/registrations/registration";
import type { AccessScope } from "@cpsdesk/contracts";
import { lifetimeSeconds } from "../../oauth/policy";
import { OAuthRedis, oauthKey } from "../../oauth/provider/oauth-redis";

export type ConsentRequest = {
  agencyId: string;
  interactionId: string;
  sessionId: string;
  accountId: string;
  clientAccountId?: string;
  client: ClientIdentity;
  redirectUri: string;
  resource: string;
  challenge: string;
  /** What the app asked for, and the part of it the person was shown. */
  requested: readonly AccessScope[];
  offered: readonly AccessScope[];
  /** The policy the person was shown. */
  revision: number;
};
// The stored value contains no raw identities, PKCE challenge or URLs. A legacy
// ticket cannot match this format and requires a fresh consent page.
function binding(request: ConsentRequest) {
  const { client } = request;
  return hashToken(
    JSON.stringify([
      "consent-v3",
      request.agencyId,
      request.interactionId,
      request.sessionId,
      request.accountId,
      ...(request.clientAccountId ? [request.clientAccountId] : []),
      client.applicationId,
      client.clientId,
      client.registrationId,
      client.digest,
      client.profileVersion,
      request.redirectUri,
      request.resource,
      request.requested,
      request.offered,
      request.challenge,
      request.revision,
    ]),
  );
}

@Injectable()
export class ConsentRepository {
  constructor(private store: OAuthRedis) {}
  async issue(request: ConsentRequest) {
    const ticket = newToken();
    await this.store.client.set(
      oauthKey(request.agencyId, "choice", ticket),
      binding(request),
      "EX",
      lifetimeSeconds.Interaction,
    );
    return ticket;
  }
  async consume(request: ConsentRequest, ticket: string) {
    const choice = oauthKey(request.agencyId, "choice", ticket);
    const decision = oauthKey(request.agencyId, "decision", request.interactionId);
    // Multiple tabs can hold tickets. Exactly one decision may finish an interaction.
    return (
      (await this.store.client.eval(
        `
 if redis.call('get', KEYS[1]) ~= ARGV[1] then return 0 end
 redis.call('del', KEYS[1])
 if redis.call('set', KEYS[2], '1', 'EX', ARGV[2], 'NX') then return 1 end
 return 0`,
        2,
        choice,
        decision,
        binding(request),
        lifetimeSeconds.Interaction,
      )) === 1
    );
  }
}
