import { Injectable } from "@nestjs/common";
import { newToken } from "../../core/auth/tokens";
import { lifetimeSeconds } from "../oauth/policy";
import { OAuthRedis, oauthKey } from "../oauth/provider/oauth-redis";

export type ConsentRequest = {
  agencyId: string;
  interactionId: string;
  sessionId: string;
  /** The policy the person was shown; a later change spends the ticket. */
  revision: number;
};
const binding = ({ interactionId, sessionId, revision }: ConsentRequest) =>
  [interactionId, sessionId, revision].join(":");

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
