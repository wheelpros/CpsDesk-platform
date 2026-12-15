import { afterAll, expect, it, vi } from "vitest";
import { revalidate } from "../../../src/modules/oauth/cimd/revalidation";
import { DocumentTransport } from "../../../src/modules/oauth/cimd/transport";
import { OAuthRedis, oauthKey } from "../../../src/modules/oauth/provider/oauth-redis";
import { ClientsRepository } from "../../../src/modules/oauth/registrations/clients.repository";
import { mcpFixture, type Pair } from "../support/mcp/fixture";
import { authorize } from "../support/mcp/oauth/authorization";
import { hostedDocuments } from "../support/mcp/oauth/hosted-documents";
import { exchange, invoke } from "../support/mcp/requests";
import { replica } from "../support/mcp/replica";
import { agencyIdOf } from "../support/people";

const chat = hostedDocuments.ChatGPT.client_id;
const claude = hostedDocuments.Claude.client_id;
const fixture = mcpFixture(true);
const transport = vi
  .spyOn(DocumentTransport.prototype, "retrieve")
  .mockImplementation(async (id) => ({
    body: Object.values(hostedDocuments).find((doc) => doc.client_id === id),
    ttl: 300,
  }));
afterAll(() => {
  transport.mockRestore();
});
it("advertises CIMD alone and rejects unknown URLs before I/O", async () => {
  const { first, cookie } = fixture();
  const server = await first.fetch("/.well-known/oauth-authorization-server");
  const metadata = await server.json();
  expect(metadata).toMatchObject({
    client_id_metadata_document_supported: true,
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: ["whoami"],
  });
  expect(metadata).not.toHaveProperty("registration_endpoint");
  await expect(
    authorize(first.fetch, cookie, "allow", { clientId: chat + "?x" }),
  ).rejects.toThrow();
  expect(transport).not.toHaveBeenCalled();
});
it.each(["ChatGPT", "Claude"] as const)(
  "binds %s across replicas and rotates refresh",
  async (client) => {
    const { first, second, cookie, portal } = fixture();
    const client_id = client === "Claude" ? claude : chat;
    const options = { clientId: client_id, client };
    const [denied, { error, ...proof }] = await Promise.all([
      authorize(first.fetch, cookie, "deny", options),
      authorize(second.fetch, cookie, "allow", options),
    ]);
    expect(denied.error).toBe("access_denied");
    expect(error).toBeNull();
    const exchangeResult = await exchange(first.fetch, {
      ...proof,
      grant_type: "authorization_code",
    });
    expect(exchangeResult.status).toBe(200);
    const pair = (await exchangeResult.json()) as Pair;
    expect((await invoke(second.fetch, pair.access_token)).status).toBe(200);
    const refreshed = await exchange(second.fetch, {
      grant_type: "refresh_token",
      refresh_token: pair.refresh_token,
      client_id,
    });
    expect(refreshed.status).toBe(200);
    const rotated = (await refreshed.json()) as Pair;
    expect(rotated.refresh_token).toBeTruthy();
    expect(rotated.refresh_token).not.toBe(pair.refresh_token);
    expect(transport.mock.calls.filter(([url]) => url === client_id)).toHaveLength(1);
    const agency = await agencyIdOf(portal.app, "demo");
    const clients = portal.app.get(ClientsRepository);
    expect(await clients.find(agency, client_id)).toBeUndefined();
    expect(
      await clients.resolveClient(await agencyIdOf(portal.app, "beta"), client_id),
    ).toBeUndefined();
    if (client === "Claude") {
      const disabled = await replica({
        ...portal,
        config: { ...portal.config, MCP_OAUTH_CIMD: false },
      });
      try {
        const metadata = await disabled.fetch("/.well-known/oauth-authorization-server");
        expect(await metadata.json()).not.toHaveProperty("client_id_metadata_document_supported");
        expect((await invoke(disabled.fetch, rotated.access_token)).status).toBe(401);
        await expect(authorize(disabled.fetch, cookie, "allow", options)).rejects.toThrow();
        const staticPair = await fixture().tokens();
        expect((await invoke(disabled.fetch, staticPair.access_token)).status).toBe(200);
      } finally {
        await disabled.close();
      }
      await clients.deactivate(agency, client_id, "revoked");
    } else {
      await portal.app.get(OAuthRedis).client.del(oauthKey(agency, "cimd", client_id));
      transport.mockRejectedValueOnce(new Error("timeout"));
      await expect(authorize(first.fetch, cookie, "allow", options)).rejects.toThrow();
      expect(transport.mock.calls.filter(([url]) => url === client_id)).toHaveLength(2);
      expect((await invoke(second.fetch, rotated.access_token)).status).toBe(200);
      transport.mockResolvedValueOnce({ body: { client_id: claude }, ttl: 300 });
      await expect(authorize(first.fetch, cookie, "allow", options)).rejects.toThrow();
      expect(transport.mock.calls.filter(([url]) => url === client_id)).toHaveLength(3);
    }
    expect((await invoke(first.fetch, rotated.access_token)).status).toBe(401);
    expect(
      (
        await exchange(second.fetch, {
          grant_type: "refresh_token",
          refresh_token: rotated.refresh_token,
          client_id,
        })
      ).status,
    ).toBeGreaterThanOrEqual(400);
  },
);

it("rejects poisoned cache entries, honors no-store and bounds repeated misses", async () => {
  const redis = fixture().portal.app.get(OAuthRedis).client;
  const agency = "isolated-cache-test";
  const key = oauthKey(agency, "cimd", chat);
  await redis.set(key, "different-digest", "EX", 60);
  const refresh = vi.fn(async () => ({ digest: "expected", ttl: 0 }));
  const resolve = () =>
    revalidate(redis, agency, chat, AbortSignal.timeout(2000), async () => "expected", refresh);
  for (let n = 0; n < 12; n++) await resolve();
  expect(refresh).toHaveBeenCalledTimes(12);
  await expect(resolve()).rejects.toThrow("Metadata limit");
  expect(refresh).toHaveBeenCalledTimes(12);
});

it("rechecks SQL when another replica fills the cold cache between lookup and lease", async () => {
  const redis = fixture().portal.app.get(OAuthRedis).client;
  const agency = "concurrent-cold-start";
  const key = oauthKey(agency, "cimd", chat);
  const current = vi.fn(async (): Promise<string | undefined> => "approved");
  current.mockImplementationOnce(async () => {
    await redis.set(key, "approved", "EX", 60);
    return undefined;
  });
  const refresh = vi.fn(async () => ({ digest: "approved", ttl: 60 }));
  await revalidate(redis, agency, chat, AbortSignal.timeout(2000), current, refresh);
  expect(refresh).not.toHaveBeenCalled();
  expect(current).toHaveBeenCalledTimes(2);
  expect(await redis.get(oauthKey(agency, "cimd-budget", agency))).toBeNull();

  // Even a plausible cache entry cannot substitute for a missing SQL identity.
  await revalidate(redis, agency, chat, AbortSignal.timeout(2000), async () => undefined, refresh);
  expect(refresh).toHaveBeenCalledTimes(1);
});

it("cannot publish a stale result or release a successor's lease", async () => {
  const redis = fixture().portal.app.get(OAuthRedis).client;
  const agency = "lease-change";
  const key = oauthKey(agency, "cimd", chat);
  await expect(
    revalidate(
      redis,
      agency,
      chat,
      AbortSignal.timeout(2000),
      async () => "current",
      async () => {
        await redis.set(key + ":lock", "successor", "EX", 5);
        return { digest: "late", ttl: 60 };
      },
    ),
  ).rejects.toThrow("Lost metadata lease");
  expect(await redis.get(key)).toBeNull();
  expect(await redis.get(key + ":lock")).toBe("successor");
});
