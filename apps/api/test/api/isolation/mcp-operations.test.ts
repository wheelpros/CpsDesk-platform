import { expect, it, vi } from "vitest";
import { GrantBindings } from "../../../src/modules/oauth/provider/grant-bindings";
import { GrantsRepository } from "../../../src/modules/connected-apps/grants/grants.repository";
import { replica } from "../support/mcp/replica";
import { retryAfter } from "../../../src/modules/mcp/limits/ingress";
import { CallBudget } from "../../../src/modules/mcp/limits/call-budget";
import type { StaffPrincipal } from "../../../src/modules/mcp/access/principal";
import { OAuthRedis, oauthKey } from "../../../src/modules/oauth/provider/oauth-redis";
import { caller, agencyIdOf } from "../support/people";
import { mcpFixture } from "../support/mcp/fixture";
import { invoke, exchange } from "../support/mcp/requests";
import { clientId } from "../support/mcp/oauth/issuer";
import { withoutApprovalAudit, withActivityLock } from "../support/mcp/audit-failure.repository";

const fixture = mcpFixture();

it("checks MCP Origin on GET without changing discovery or the normal 405", async () => {
  const { first } = fixture();
  const headers = { origin: "https://beta.cpsdesk.test" };
  expect((await first.fetch("/api/mcp", { headers })).status).toBe(403);
  expect((await first.fetch("/api/mcp")).status).toBe(405);
  expect((await first.fetch("/.well-known/oauth-authorization-server", { headers })).status).toBe(
    200,
  );
});

it("rejects large protocol bodies before credentials or activity handling", async () => {
  const { first } = fixture();
  const large = "x".repeat(65536);
  expect((await invoke(first.fetch, "", { args: { large } })).status).toBe(413);
  expect((await exchange(first.fetch, { code: large })).status).toBe(413);
  const challenge = await invoke(first.fetch, "");
  expect(challenge.headers.get("www-authenticate")).toContain('scope="whoami"');
});

it.each(["AccessToken", "RefreshToken"])(
  "preserves the %s for retry when revocation cannot be audited",
  async (model) => {
    const { first, second, tokens, portal, cookie } = fixture();
    const { access_token: token, refresh_token } = await tokens();
    const list = async () =>
      (await caller(portal.app, "demo")(cookie, "GET", "/api/me/connected-apps")).json().items;
    expect(await list()).toHaveLength(1);
    const handle = model === "AccessToken" ? token : refresh_token;
    const revoke = (client = clientId) =>
      first.fetch("/api/oauth/revoke", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token: handle, client_id: client }),
      });
    expect((await revoke("cpsdesk-claude")).status).toBe(200);
    expect((await invoke(second.fetch, token)).status).toBe(200);
    const failed = await withoutApprovalAudit(portal, () => revoke());
    expect(failed.status).toBeGreaterThanOrEqual(500);
    const agency = await agencyIdOf(portal.app, "demo");
    const redis = portal.app.get(OAuthRedis).client;
    expect(await redis.exists(oauthKey(agency, model, handle))).toBe(1);
    expect((await invoke(second.fetch, token)).status).toBe(401);
    expect(await list()).toHaveLength(1);
    expect((await revoke()).status).toBe(200);
    expect(await list()).toHaveLength(0);
    expect(
      (await exchange(second.fetch, { grant_type: "refresh_token", refresh_token })).status,
    ).toBe(400);
    expect((await invoke(second.fetch, token)).status).toBe(401);
  },
);

it("counts a shared IPv6 prefix across replicas without charging other agencies or portal traffic", async () => {
  const { portal, first, second, cookie } = fixture();
  const redis = portal.app.get(OAuthRedis).client;
  const ip = "2001:db8:1234::1";
  const headers = { "x-forwarded-for": ip };
  for (let n = 0; n < 39; n++) expect(await retryAfter(redis, "demo", "authorize", ip)).toBe(0);
  const path = "/api/oauth/authorize";
  const last = await first.fetch(path, { headers });
  expect(last.status).toBe(400);
  const limited = await second.fetch(path, { headers: { "x-forwarded-for": "2001:db8:1234::2" } });
  expect(limited.status).toBe(429);
  expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
  const beta = await replica({ ...portal, config: { ...portal.config, MCP_AGENCIES: ["beta"] } });
  try {
    expect((await beta.fetch("https://beta.cpsdesk.test" + path, { headers })).status).toBe(400);
    expect((await beta.fetch(path, { headers })).status).toBe(404);
  } finally {
    await beta.close();
  }
  expect((await first.fetch("/api/auth/me", { headers: { ...headers, cookie } })).status).toBe(200);
  expect((await first.fetch("/.well-known/oauth-authorization-server", { headers })).status).toBe(
    200,
  );
});

it("shares a person's budget across grants without blocking another staff member", async () => {
  const { portal } = fixture();
  const budget = portal.app.get(CallBudget);
  const principal: Omit<StaffPrincipal, "grantId"> = {
    source: "mcp",
    agencyId: "budget-test",
    userId: "one",
    applicationId: "app",
    requestId: "test",
    displayName: "Test",
    agency: "Test",
    timeZone: "UTC",
    defaultLocale: "en",
    access: new Map(),
  };
  for (let n = 0; n < 60; n++) {
    const result = await budget.take({ ...principal, grantId: String(n % 2) });
    if (!result.allowed) throw new Error("unexpected limit");
    await result.release();
  }
  const next = { ...principal, grantId: "third" };
  expect(await budget.take(next)).toMatchObject({ allowed: false, retryAfter: expect.any(Number) });
  const other = await budget.take({ ...next, userId: "two", grantId: "fourth" });
  expect(other.allowed).toBe(true);
  if (other.allowed) await other.release();
});

it("bounds a stalled activity insert and recovers without returning unaudited data", async () => {
  const { portal, first, tokens, user } = fixture();
  const { access_token } = await tokens();
  const call = () => invoke(first.fetch, access_token);
  const failed = await withActivityLock(portal, async () => {
    const signal = AbortSignal.timeout(3000);
    return invoke(first.fetch, access_token, { signal });
  });
  expect(failed.status).toBeGreaterThanOrEqual(500);
  expect(await failed.text()).not.toContain(user.name);
  expect((await call()).status).toBe(200);
});

it("denies a refresh with a malformed consumption marker", async () => {
  const { portal, tokens, second } = fixture();
  const { refresh_token } = await tokens();
  const agency = await agencyIdOf(portal.app, "demo");
  const redis = portal.app.get(OAuthRedis).client;
  await redis.hset(oauthKey(agency, "RefreshToken", refresh_token), "consumed", "corrupt");
  const response = await exchange(second.fetch, { grant_type: "refresh_token", refresh_token });
  expect(response.status).toBe(400);
  expect(await response.json()).not.toHaveProperty("access_token");
});

it("keeps the portal limit separate and revocation open when exchange is full", async () => {
  const { portal, cookie } = fixture();
  const limited = await replica({
    ...portal,
    config: { ...portal.config, RATE_LIMIT_PER_MINUTE: 1 },
  });
  try {
    const ip = "192.0.2.33";
    const headers = { "x-forwarded-for": ip, cookie };
    const redis = portal.app.get(OAuthRedis).client;
    for (let i = 0; i < 60; i++) expect(await retryAfter(redis, "demo", "token", ip)).toBe(0);
    const form = {
      method: "POST",
      headers: { ...headers, "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: "unknown", client_id: clientId }),
    };
    expect((await limited.fetch("/api/oauth/token", form)).status).toBe(429);
    expect((await limited.fetch("/api/oauth/revoke", form)).status).toBe(200);
    for (let i = 0; i < 2; i++)
      expect(
        (await limited.fetch("/.well-known/oauth-authorization-server", { headers })).status,
      ).toBe(200);
    expect((await limited.fetch("/api/auth/me", { headers })).status).toBe(200);
    expect((await limited.fetch("/api/auth/me", { headers })).status).toBe(429);
  } finally {
    await limited.close();
  }
});

it("shares simultaneous family callbacks and rechecks a later request", async () => {
  const { portal } = fixture();
  const agency = await agencyIdOf(portal.app, "demo");
  const revoke = () => portal.app.get(GrantBindings).revoke(agency, "test-family");
  const spy = vi.spyOn(portal.app.get(GrantsRepository), "revoke");
  try {
    await Promise.all([revoke(), revoke(), revoke()]);
    expect(spy).toHaveBeenCalledTimes(1);
    await revoke();
    expect(spy).toHaveBeenCalledTimes(2);
  } finally {
    spy.mockRestore();
  }
});

it("reclaims expired leases without letting their owners release a replacement", async () => {
  const { portal } = fixture();
  const redis = portal.app.get(OAuthRedis).client;
  const principal: StaffPrincipal = {
    source: "mcp",
    agencyId: "lease-demo",
    userId: "one",
    applicationId: "app",
    grantId: "abc",
    requestId: "test",
    agency: "demo",
    displayName: "Test",
    timeZone: "UTC",
    defaultLocale: "en",
    access: new Map(),
  };
  const budget = portal.app.get(CallBudget);
  const key = oauthKey(principal.agencyId, "grant-budget", principal.grantId) + ":active";
  const abandoned = await Promise.all([
    budget.take(principal),
    budget.take(principal),
    budget.take(principal),
  ]);
  expect((await budget.take(principal)).allowed).toBe(false);
  expect(await redis.pttl(key)).toBeGreaterThan(0);
  expect(await redis.pttl(key)).toBeLessThanOrEqual(15000);
  await redis.pexpire(key, 1);
  await expect.poll(() => redis.exists(key)).toBe(0);
  const replacement = await budget.take(principal);
  expect(replacement.allowed).toBe(true);
  for (const ticket of abandoned) if (ticket.allowed) await ticket.release();
  expect(await redis.zcard(key)).toBe(1);
  if (replacement.allowed) await replacement.release();
  expect(await redis.zcard(key)).toBe(0);
});

it("fails closed on slow Redis and recovers after the local pause", async () => {
  const { portal, first, tokens, user } = fixture();
  const { access_token } = await tokens();
  const redis = portal.app.get(OAuthRedis).client;
  await redis.call("CLIENT", "PAUSE", "1600", "ALL");
  const response = await invoke(first.fetch, access_token, { signal: AbortSignal.timeout(3500) });
  expect(response.status).toBe(503);
  expect(response.headers.get("retry-after")).toBe("1");
  expect(await response.text()).not.toContain(user.name);
  await expect.poll(() => redis.ping(), { timeout: 3000 }).toBe("PONG");
  expect((await invoke(first.fetch, access_token)).status).toBe(200);
});
