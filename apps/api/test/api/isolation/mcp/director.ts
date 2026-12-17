import { randomUUID } from "node:crypto";
import {
  connectionPolicy,
  savedConnectionPolicy,
  staffConnectionPage,
  type ConnectionPolicy,
} from "@cpsdesk/contracts";
import { afterEach, expect, it } from "vitest";
import { type McpFixture } from "../../support/mcp/fixture";
import { issuer } from "../../support/mcp/oauth/issuer";
import { allowApps, everyApp } from "../../support/mcp/policy";
import { exchange, invoke } from "../../support/mcp/requests";
import { caller, signInAs } from "../../support/people";
import { hostOf, originOf, signIn, type TestApp } from "../../support/test-app";

const path = "/api/settings/connected-apps";
type Method = "GET" | "POST" | "PUT" | "DELETE";

/** A browser on the pilot's own HTTPS origin, which management writes insist on. */
function pilot(portal: TestApp) {
  return (cookie: string, method: Method, url: string, payload?: object) =>
    portal.app.inject({
      method,
      url,
      payload,
      headers: { host: hostOf("demo"), origin: issuer, cookie },
    });
}

export function directorCases(fixture: McpFixture) {
  afterEach(() => allowApps(fixture().portal));

  const current = async () => {
    const { portal, cookie } = fixture();
    return connectionPolicy.parse((await pilot(portal)(cookie, "GET", path)).json());
  };
  const save = async (policy: Pick<ConnectionPolicy, "revision">, apps: string[]) => {
    const { portal, cookie } = fixture();
    const update = {
      revision: policy.revision,
      staffEnabled: apps.length > 0,
      applications: apps.map((id) => ({ id, access: [] })),
    };
    return pilot(portal)(cookie, "PUT", path, update);
  };

  it("refuses everyone but the Director on the pilot host", async () => {
    const { portal, cookie, tokens } = fixture();
    const { app } = portal;
    const admin = await signInAs(app, "admin", "demo");
    const client = await signIn(app, "demo", undefined, "client@acme.test");
    const beta = await signIn(app, "beta");
    const { access_token } = await tokens();
    const id = randomUUID();
    const routes: [Method, string, object?][] = [
      ["GET", path],
      ["GET", path + "/registration-status"],
      ["PUT", path, { revision: 0, staffEnabled: false, applications: [] }],
      ["GET", path + "/connections"],
      ["DELETE", path + "/connections/" + id],
      ["POST", path + "/disconnect", { target: "everyone", revision: 0 }],
    ];
    for (const [method, url, payload] of routes) {
      expect((await caller(app, "beta")(beta, method, url, payload)).statusCode).toBe(404);
      for (const other of [admin, client]) {
        expect((await pilot(portal)(other, method, url, payload)).statusCode).toBe(403);
      }
      const headers = { host: hostOf("demo"), origin: issuer };
      const bearer = { ...headers, authorization: "Bearer " + access_token };
      expect((await app.inject({ method, url, payload, headers: bearer })).statusCode).toBe(401);
      if (method === "GET") continue;
      const foreign = { ...headers, origin: originOf("beta"), cookie };
      expect((await app.inject({ method, url, payload, headers: foreign })).statusCode).toBe(403);
    }
    for (const bad of [id, "bad"]) {
      const url = path + "/connections/" + bad;
      expect((await pilot(portal)(cookie, "DELETE", url)).statusCode).toBe(404);
    }
  });

  it("refuses a stale save, an unknown app and an unnamed target", async () => {
    const { portal, cookie } = fixture();
    const policy = await current();
    expect((await save(policy, ["someone-else"])).statusCode).toBe(400);
    const replies = await Promise.all([save(policy, everyApp), save(policy, everyApp)]);
    expect(replies.map((r) => r.statusCode).sort()).toEqual([200, 409]);
    const stale = { target: "everyone", revision: policy.revision };
    const url = path + "/disconnect";
    expect((await pilot(portal)(cookie, "POST", url, stale)).statusCode).toBe(409);
    expect((await pilot(portal)(cookie, "POST", url, {})).statusCode).toBe(400);
  });

  it("rejects invalid bulk targets without changing the revision", async () => {
    const { portal, cookie } = fixture();
    const { revision } = await current();
    const beta = await signIn(portal.app, "beta");
    const foreign = (await caller(portal.app, "beta")(beta, "GET", "/api/auth/me")).json().id;
    for (const target of [
      { target: "person", userId: foreign },
      { target: "person", userId: randomUUID() },
      { target: "application", applicationId: "unknown" },
    ]) {
      const response = await pilot(portal)(cookie, "POST", path + "/disconnect", {
        ...target,
        revision,
      });
      expect(response.statusCode).toBe(404);
    }
    expect((await current()).revision).toBe(revision);
  });

  it("ends only the removed app's connections and never revives them", async () => {
    const { first, second, cookie, tokens } = fixture();
    const chatgpt = await tokens(cookie, "ChatGPT");
    const claude = await tokens(cookie, "Claude");

    const removed = await save(await current(), ["cpsdesk-claude"]);
    const saved = savedConnectionPolicy.parse(removed.json());
    expect(saved.disconnected).toBeGreaterThan(0);
    expect(saved.policy.applications.map((app) => app.allowed)).toEqual([false, true]);
    await save(saved.policy, everyApp);

    for (const replica of [first, second]) {
      expect((await invoke(replica.fetch, chatgpt.access_token)).status).toBe(401);
      expect((await invoke(replica.fetch, claude.access_token)).status).toBe(200);
    }
    const refresh = { grant_type: "refresh_token", refresh_token: chatgpt.refresh_token };
    expect((await exchange(second.fetch, refresh)).status).toBe(400);
  });

  it("keeps everything off until the Director opts in again", async () => {
    const { first, cookie, tokens } = fixture();
    const { access_token } = await tokens(cookie);
    await save(await current(), []);
    const off = await current();
    expect(off).toMatchObject({ staffEnabled: false, connections: 0 });
    await save(off, everyApp);
    expect((await invoke(first.fetch, access_token)).status).toBe(401);
    expect((await current()).connections).toBe(0);
  });

  it("disconnects one person, then everyone, and records who did it", async () => {
    const { first, portal, cookie, tokens } = fixture();
    const director = pilot(portal);
    const owner = await signInAs(portal.app, "account_manager", "demo");
    const theirs = await tokens(owner);
    const mine = await tokens(cookie);

    const { people, revision } = await current();
    const person = people.find((entry) => entry.name !== undefined)!;
    const listed = staffConnectionPage.parse(
      (await director(cookie, "GET", path + "/connections?userId=" + person.id)).json(),
    );
    expect(listed.items.every((item) => item.person.id === person.id)).toBe(true);

    const me = (await director(owner, "GET", "/api/auth/me")).json();
    const target = { target: "person", userId: me.id, revision };
    const one = await director(cookie, "POST", path + "/disconnect", target);
    expect(one.json()).toEqual({ disconnected: 1, revision: revision + 1 });
    expect((await invoke(first.fetch, theirs.access_token)).status).toBe(401);
    expect((await invoke(first.fetch, mine.access_token)).status).toBe(200);

    const everyone = { target: "everyone", revision: revision + 1 };
    await director(cookie, "POST", path + "/disconnect", everyone);
    expect((await invoke(first.fetch, mine.access_token)).status).toBe(401);

    const history = (await director(cookie, "GET", "/api/audit-events")).json();
    const actions = history.items.map((event: { action: string }) => event.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        "connected_app.approved",
        "connected_app.policy_changed",
        "connected_app.bulk_disconnected",
      ]),
    );
  });
}
