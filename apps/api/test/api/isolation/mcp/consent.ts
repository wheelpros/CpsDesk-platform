import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { newToken } from "../../../../src/core/auth/tokens";
import {
  ConsentRepository,
  type ConsentRequest,
} from "../../../../src/modules/connected-apps/consent/consent.repository";
import { registry } from "../../../../src/modules/oauth/clients";
import { lifetimeSeconds } from "../../../../src/modules/oauth/policy";
import { OAuthRedis, oauthKey } from "../../../../src/modules/oauth/provider/oauth-redis";
import type { McpFixture } from "../../support/mcp/fixture";
import { clientId, redirect, resource } from "../../support/mcp/oauth/issuer";
import { agencyIdOf } from "../../support/people";

export function consentCases(fixture: McpFixture) {
  it("binds each one-time choice to the exact approval and rejects legacy tickets", async () => {
    const { portal, user } = fixture();
    const tickets = portal.app.get(ConsentRepository);
    const redis = portal.app.get(OAuthRedis).client;
    const client = registry.resolveClient(clientId)!;
    const request: ConsentRequest = {
      agencyId: await agencyIdOf(portal.app, "demo"),
      sessionId: randomUUID(),
      interactionId: newToken(),
      accountId: user.id,
      client,
      redirectUri: redirect,
      resource,
      challenge: newToken(),
      requested: ["clients:read", "projects:read"],
      offered: ["clients:read"],
      revision: 3,
    };
    const changes: Partial<ConsentRequest>[] = [
      { agencyId: await agencyIdOf(portal.app, "beta") },
      { interactionId: newToken() },
      { accountId: randomUUID() },
      { sessionId: randomUUID() },
      { client: { ...client, applicationId: "cpsdesk-claude" } },
      { client: { ...client, clientId: "https://chatgpt.com/oauth/client.json" } },
      { client: { ...client, registrationId: randomUUID() } },
      { client: { ...client, digest: "0".repeat(64) } },
      { client: { ...client, profileVersion: 2 } },
      { redirectUri: redirect + "/" },
      { resource: resource + "/" },
      { challenge: newToken() },
      { requested: ["clients:read"] },
      { offered: ["clients:read", "projects:read"] },
      { offered: [] },
      { revision: 4 },
    ];
    for (const change of changes) {
      const ticket = await tickets.issue(request);
      expect(await tickets.consume({ ...request, ...change }, ticket)).toBe(false);
    }
    const legacy = newToken();
    await redis.set(
      oauthKey(request.agencyId, "choice", legacy),
      [request.interactionId, request.sessionId, request.revision].join(":"),
      "EX",
      600,
    );
    expect(await tickets.consume(request, legacy)).toBe(false);

    const ticket = await tickets.issue(request);
    const key = oauthKey(request.agencyId, "choice", ticket);
    expect(await redis.get(key)).toMatch(/^[0-9a-f]{64}$/);
    expect(await redis.ttl(key)).toBeGreaterThan(0);
    expect(await redis.ttl(key)).toBeLessThanOrEqual(lifetimeSeconds.Interaction);
    const other = new OAuthRedis(portal.config);
    try {
      if (other.client.status !== "ready") await once(other.client, "ready");
      const second = new ConsentRepository(other);
      const another = await second.issue(request);
      const results = await Promise.all([
        tickets.consume(request, ticket),
        second.consume(request, another),
      ]);
      expect(results.sort()).toEqual([false, true]);
      expect(await tickets.consume(request, ticket)).toBe(false);
      expect(await second.consume(request, another)).toBe(false);
    } finally {
      await other.onModuleDestroy();
    }
  });
}
