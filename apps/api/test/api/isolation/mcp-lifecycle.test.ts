import { expect, it, vi } from "vitest";
import { Logger } from "@nestjs/common";
import { ageSession } from "../support/mcp/session-age.repository";
import { OAuthRedis, oauthKey } from "../../../src/modules/oauth/provider/oauth-redis";
import { RefusalsRepository } from "../../../src/modules/connected-apps/grants/refusals.repository";
import { lifetimeSeconds } from "../../../src/modules/oauth/policy";
import { replica } from "../support/mcp/replica";
import { activityPage } from "@cpsdesk/contracts";
import { mcpFixture, type Pair } from "../support/mcp/fixture";
import { approvedCode, authorize } from "../support/mcp/oauth/authorization";
import { clientId } from "../support/mcp/oauth/issuer";
import { exchange, invoke } from "../support/mcp/requests";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { signIn } from "../support/test-app";

const fixture = mcpFixture();

async function expire(
  kind: "AuthorizationCode" | "AccessToken" | "RefreshToken" | "Interaction",
  id: string,
) {
  const { portal } = fixture();
  const redis = portal.app.get(OAuthRedis).client;
  const key = oauthKey(await agencyIdOf(portal.app, "demo"), kind, id);
  const ttl = await redis.ttl(key);
  expect(ttl).toBeGreaterThan(0);
  expect(ttl).toBeLessThanOrEqual(lifetimeSeconds[kind]);
  expect(await redis.pexpire(key, 0)).toBe(1);
}

const refresh = (refresh_token: string) => ({ grant_type: "refresh_token", refresh_token });

it("cannot finish a consent decision after the interaction expires", async () => {
  const { first, cookie } = fixture();
  let expired = false;
  const attempt = authorize(async (url, init) => {
    if (init?.method === "POST") {
      await expire("Interaction", new URL(url).pathname.split("/").at(-1)!);
      expired = true;
    }
    return first.fetch(url, init);
  }, cookie);
  await expect(attempt).rejects.toThrow(/\(40[0134]\)/);
  expect(expired).toBe(true);
});

it("expires single-use codes and keeps access and refresh deadlines independent", async () => {
  const { first, second, tokens, cookie } = fixture();
  const proof = await approvedCode(first.fetch, cookie);
  await expire("AuthorizationCode", proof.code);
  const expired = await exchange(second.fetch, proof);
  expect(expired.status).toBe(400);
  expect(await expired.json()).toMatchObject({ error: "invalid_grant" });

  const issued = await tokens();
  await expire("AccessToken", issued.access_token);
  expect((await invoke(first.fetch, issued.access_token)).status).toBe(401);
  const response = await exchange(second.fetch, refresh(issued.refresh_token));
  expect(response.status).toBe(200);
  const rotated = (await response.json()) as Pair;
  expect((await invoke(first.fetch, rotated.access_token)).status).toBe(200);
  await expire("RefreshToken", rotated.refresh_token);
  expect((await exchange(first.fetch, refresh(rotated.refresh_token))).status).toBe(400);
});

it("closes just the originating grant on sign-out", async () => {
  const { portal, first, second, tokens } = fixture();
  const session = await signIn(portal.app, "demo");
  const pair = await tokens(session);
  const independent = await tokens();
  const result = await caller(portal.app, "demo")(session, "POST", "/api/auth/sign-out");
  expect(result.statusCode).toBe(204);
  expect((await invoke(first.fetch, pair.access_token)).status).toBe(401);
  expect((await exchange(second.fetch, refresh(pair.refresh_token))).status).toBe(400);
  expect((await invoke(second.fetch, independent.access_token)).status).toBe(200);
});

it.each(["idle", "absolute"] as const)(
  "keeps the app connected after its portal session times out, until the person is deactivated (%s)",
  async (mode) => {
    const { portal, first, second, cookie, tokens } = fixture();
    const call = caller(portal.app, "demo");
    const session = await signInAs(portal.app, "admin", "demo");
    const { id } = (await call(session, "GET", "/api/auth/me")).json() as { id: string };
    const pair = await tokens(session);
    await ageSession(portal, session, mode);

    expect((await call(session, "GET", "/api/auth/me")).statusCode).toBe(401);
    expect((await invoke(first.fetch, pair.access_token)).status).toBe(200);
    const response = await exchange(second.fetch, refresh(pair.refresh_token));
    expect(response.status).toBe(200);
    const next = (await response.json()) as Pair;
    expect((await call(session, "GET", "/api/auth/me")).statusCode).toBe(401);

    const active = (on: boolean) =>
      call(cookie, "PUT", "/api/settings/staff/" + id + "/active", { active: on });
    expect((await active(false)).statusCode).toBe(200);
    expect((await active(true)).statusCode).toBe(200);
    expect((await invoke(first.fetch, next.access_token)).status).toBe(401);
    expect((await exchange(second.fetch, refresh(next.refresh_token))).status).toBe(400);
  },
);

it.each(["replay", "revoke"])(
  "invalidates every descendant after a refresh race with %s",
  async (mode) => {
    const { first, second, tokens } = fixture();
    const pair = await tokens();
    const rotate = () => exchange(first.fetch, refresh(pair.refresh_token));
    const other = () =>
      mode === "replay"
        ? exchange(second.fetch, refresh(pair.refresh_token))
        : second.fetch("/api/oauth/revoke", {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ client_id: clientId, token: pair.access_token }),
          });
    const [one, two] = await Promise.all([rotate(), other()]);
    if (mode === "replay") {
      expect([one.status, two.status].sort()).toEqual([200, 400]);
    } else {
      expect(two.status).toBe(200);
      expect([200, 400]).toContain(one.status);
    }
    const families = [pair];
    for (const reply of mode === "replay" ? [one, two] : [one]) {
      if (reply.ok) families.push((await reply.json()) as Pair);
    }
    for (const issued of families) {
      expect((await invoke(second.fetch, issued.access_token)).status).toBe(401);
      expect((await exchange(first.fetch, refresh(issued.refresh_token))).status).toBe(400);
    }
  },
);

it("reads a changed staff identity without increasing the consent ceiling", async () => {
  const { portal, cookie, second, tokens } = fixture();
  const admin = await signInAs(portal.app, "admin", "demo");
  const call = caller(portal.app, "demo");
  const { id } = (await call(admin, "GET", "/api/auth/me")).json() as { id: string };
  const pair = await tokens(admin);
  const staff = (await call(cookie, "GET", "/api/settings/staff")).json() as {
    items: { id: string; version: number }[];
  };
  const update = await call(cookie, "PUT", "/api/settings/staff/" + id, {
    version: staff.items.find((person) => person.id === id)!.version,
    name: "Changed Staff",
    role: "super_admin",
    departmentId: null,
    reportsToId: null,
  });
  expect(update.statusCode).toBe(200);
  const result = await invoke(second.fetch, pair.access_token);
  expect(await result.json()).toHaveProperty("result.structuredContent", {
    agency: "Acme Agency",
    displayName: "Changed Staff",
    capabilities: ["whoami"],
  });
  expect((await call(admin, "GET", "/api/settings/connected-apps")).statusCode).toBe(403);
});

it("preserves activity and refresh replay protection across a pilot shutdown and restart", async () => {
  const { portal, first, cookie, tokens } = fixture();
  const pair = await tokens();
  const original = refresh(pair.refresh_token);
  const response = await exchange(first.fetch, original);
  expect(response.status).toBe(200);
  const next = (await response.json()) as Pair;
  expect((await invoke(first.fetch, next.access_token)).status).toBe(200);
  const history = async (server: typeof first) =>
    activityPage.parse(
      await (await server.fetch("/api/me/connected-apps/activity", { headers: { cookie } })).json(),
    );
  const before = await history(first);
  expect(before.items[0]).toMatchObject({
    application: "ChatGPT",
    operation: "whoami",
    outcome: "success",
  });
  const off = await replica({ ...portal, config: { ...portal.config, MCP_PILOT: false } });
  try {
    expect((await invoke(off.fetch, next.access_token)).status).toBe(404);
    expect((await exchange(off.fetch, original)).status).toBe(404);
    expect((await off.fetch("/api/auth/me", { headers: { cookie } })).status).toBe(200);
  } finally {
    await off.close();
  }
  const restored = await replica(portal);
  try {
    expect(await history(restored)).toEqual(before);
    // Stopping the pilot alone does not revoke a valid approval.
    expect((await invoke(restored.fetch, next.access_token)).status).toBe(200);
    expect((await exchange(restored.fetch, original)).status).toBe(400);
    expect((await invoke(first.fetch, next.access_token)).status).toBe(401);
    expect((await exchange(restored.fetch, refresh(next.refresh_token))).status).toBe(400);
  } finally {
    await restored.close();
  }
});

it("keeps revoked access and refresh closed after shutdown, restart and fresh consent", async () => {
  const { portal, first, second, tokens } = fixture();
  const old = await tokens();
  const revoked = await first.fetch("/api/oauth/revoke", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, token: old.access_token }),
  });
  expect(revoked.status).toBe(200);

  async function denied(server: typeof first) {
    expect((await invoke(server.fetch, old.access_token)).status).toBe(401);
    expect((await exchange(server.fetch, refresh(old.refresh_token))).status).toBe(400);
  }
  await denied(second);
  const off = await replica({
    ...portal,
    config: { ...portal.config, MCP_PILOT: false, MCP_OAUTH_CIMD: false },
  });
  try {
    expect((await invoke(off.fetch, old.access_token)).status).toBe(404);
    expect((await exchange(off.fetch, refresh(old.refresh_token))).status).toBe(404);
  } finally {
    await off.close();
  }
  const restored = await replica(portal);
  try {
    await denied(restored);
    const fresh = await tokens();
    expect((await invoke(restored.fetch, fresh.access_token)).status).toBe(200);
    await denied(first);
    await denied(restored);
    expect((await invoke(second.fetch, fresh.access_token)).status).toBe(200);
  } finally {
    await restored.close();
  }
});

it("emits a bounded consent denial diagnostic without the request or user", async () => {
  const { first, cookie } = fixture();
  const logs = vi.spyOn(Logger.prototype, "log");
  try {
    const response = await authorize(first.fetch, cookie, "deny");
    expect(response.code.length).toBe(0);
    expect(response.error).toBe("access_denied");
    const decisions = logs.mock.calls.filter(([message]) => message?.event === "oauth_consent");
    const expected = { event: "oauth_consent", decision: "deny", applicationId: "cpsdesk-chatgpt" };
    expect(decisions.length).toBe(1);
    expect(decisions[0]?.length).toBe(1);
    expect(decisions[0]?.[0]).toEqual(expected);
  } finally {
    logs.mockRestore();
  }
});

it("records a refused app in that agency's Tracking only", async () => {
  const { portal, first, cookie } = fixture();
  const refusals = async (agency: "demo" | "beta", session: string) => {
    const reply = await caller(portal.app, agency)(session, "GET", "/api/audit-events");
    expect(reply.statusCode).toBe(200);
    const { items } = reply.json() as { items: { action: string }[] };
    return items.filter((event) => event.action === "connected_app.refused");
  };
  const before = (await refusals("demo", cookie)).length;
  await authorize(first.fetch, cookie, "deny");
  const after = await refusals("demo", cookie);
  expect(after).toHaveLength(before + 1);
  expect(JSON.stringify(after[0])).toContain("ChatGPT");
  expect(await refusals("beta", await signIn(portal.app, "beta"))).toEqual([]);
});

it("still refuses the app when the refusal can't be recorded", async () => {
  const { first, cookie } = fixture();
  const record = vi
    .spyOn(RefusalsRepository.prototype, "record")
    .mockRejectedValue(new Error("database unavailable"));
  const errors = vi.spyOn(Logger.prototype, "error");
  try {
    const response = await authorize(first.fetch, cookie, "deny");
    expect(response.error).toBe("access_denied");
    expect(errors).toHaveBeenCalledWith({
      event: "oauth_refusal_not_recorded",
      applicationId: "cpsdesk-chatgpt",
    });
  } finally {
    record.mockRestore();
    errors.mockRestore();
  }
});
