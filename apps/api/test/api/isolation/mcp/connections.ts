import { randomUUID } from "node:crypto";
import { connectionPage } from "@cpsdesk/contracts";
import { expect, it } from "vitest";
import { caller, signInAs } from "../../support/people";
import { hostOf, originOf, signIn } from "../../support/test-app";
import { issuer } from "../../support/mcp/oauth/issuer";
import { authorize } from "../../support/mcp/oauth/authorization";
import type { McpFixture } from "../../support/mcp/fixture";
import { exchange, invoke } from "../../support/mcp/requests";

const path = "/api/me/connected-apps";

export function connectionCases(fixture: McpFixture) {
  it("exposes only personal grant metadata and disconnects a single family on both replicas", async () => {
    const { portal, tokens, first, second, cookie } = fixture();
    const owner = await signInAs(portal.app, "account_manager", "demo");
    const call = caller(portal.app, "demo");
    const remove = (cookie: string, url: string) =>
      portal.app.inject({
        method: "DELETE",
        url,
        headers: { host: hostOf("demo"), origin: issuer, cookie },
      });
    await authorize(first.fetch, owner, "deny");
    expect((await call(owner, "GET", path)).json().total).toBe(0);
    const issued = await tokens(owner);
    const response = await call(owner, "GET", path);
    expect(response.statusCode).toBe(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    const page = connectionPage.parse(response.json());
    expect(page.total).toBe(1);
    const grant = page.items[0]!;
    expect(grant).toMatchObject({ applicationName: "ChatGPT", capabilities: ["whoami"] });
    const url = path + "/" + grant.id;
    const other = await tokens(owner);
    expect((await call(cookie, "GET", path)).json().items).not.toContainEqual(grant);
    for (const id of [grant.id, randomUUID(), "bad"]) {
      expect((await remove(cookie, path + "/" + id)).statusCode).toBe(404);
    }
    expect((await invoke(first.fetch, issued.access_token)).status).toBe(200);
    const used = connectionPage.parse((await call(owner, "GET", path)).json());
    expect(used.items.find((x) => x.id === grant.id)?.lastUsedAt).toEqual(expect.any(String));
    expect(used.items.find((x) => x.id !== grant.id)?.lastUsedAt).toBeNull();
    const replies = await Promise.all([remove(owner, url), remove(owner, url)]);
    expect(replies.map((r) => r.statusCode).sort()).toEqual([204, 404]);
    for (const server of [first, second]) {
      expect((await invoke(server.fetch, issued.access_token)).status).toBe(401);
    }
    const refresh = await exchange(second.fetch, {
      grant_type: "refresh_token",
      refresh_token: issued.refresh_token,
    });
    expect(refresh.status).toBe(400);
    expect((await invoke(first.fetch, other.access_token)).status).toBe(200);
    expect((await call(owner, "GET", path)).json().total).toBe(1);
  });

  it("removes the originating session's connections on sign-out", async () => {
    const { portal, first, tokens } = fixture();
    const call = caller(portal.app, "demo");
    const owner = await signInAs(portal.app, "super_admin", "demo");
    const { access_token } = await tokens(owner);
    expect((await call(owner, "POST", "/api/auth/sign-out")).statusCode).toBe(204);
    expect((await invoke(first.fetch, access_token)).status).toBe(401);
    const fresh = await signInAs(portal.app, "super_admin", "demo");
    expect((await call(fresh, "GET", path)).json().total).toBe(0);
  });

  it("keeps both management routes on the pilot host and requires a staff session and same-host writes", async () => {
    const { portal, tokens, cookie } = fixture();
    const { app } = portal;
    const beta = await signIn(app, "beta");
    const client = await signIn(app, "demo", undefined, "client@acme.test");
    const { access_token } = await tokens();
    const call = caller(app, "demo");
    const id = (await call(cookie, "GET", path)).json().items[0].id;
    const target = path + "/" + id;
    for (const method of ["GET", "DELETE"] as const) {
      const url = method === "GET" ? path : target;
      expect((await caller(app, "beta")(beta, method, url)).statusCode).toBe(404);
      expect((await call(client, method, url)).statusCode).toBe(403);
      const headers = {
        host: hostOf("demo"),
        origin: originOf("demo"),
        authorization: "Bearer " + access_token,
      };
      expect((await app.inject({ method, url, headers })).statusCode).toBe(401);
    }
    const headers = { host: hostOf("demo"), origin: originOf("beta"), cookie };
    expect((await app.inject({ method: "DELETE", url: target, headers })).statusCode).toBe(403);
    expect((await call(cookie, "GET", path + "?agencyId=beta")).statusCode).toBe(400);
  });
}
