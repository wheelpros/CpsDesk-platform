import { expect, it } from "vitest";
import { activityPage } from "@cpsdesk/contracts";
import { caller, signInAs } from "../../support/people";
import { signIn } from "../../support/test-app";
import { invoke } from "../../support/mcp/requests";
import type { McpFixture } from "../../support/mcp/fixture";
import { replica } from "../../support/mcp/replica";
const mine = "/api/me/connected-apps/activity";
const all = "/api/audit-events/ai/activity";
export function activityCases(fixture: McpFixture) {
  it("keeps activity private and filters without retaining arguments or arbitrary tool names", async () => {
    const { portal, cookie, first, tokens } = fixture();
    const call = caller(portal.app, "demo");
    const { access_token } = await tokens();
    await invoke(first.fetch, access_token, {
      name: "private-name",
      args: { secret: "private-input" },
    });
    const colleague = await signInAs(portal.app, "account_manager", "demo");
    expect((await call(colleague, "GET", all)).statusCode).toBe(403);
    expect((await call(colleague, "GET", mine)).json().items).toEqual([]);
    const beta = await signIn(portal.app, "beta");
    for (const path of [mine, all]) {
      const response = await call(cookie, "GET", path + "?operation=unknown&outcome=denied");
      expect(response.statusCode).toBe(200);
      expect(activityPage.parse(response.json()).items[0]).toMatchObject({
        operation: "unknown",
        application: "ChatGPT",
      });
      expect(response.body).not.toMatch(/private-|grantHash|actorId/);
      expect((await caller(portal.app, "beta")(beta, "GET", path)).statusCode).toBe(404);
    }
  });
  it("shares grant capacity across replicas while the browser remains available", async () => {
    const { first, second, tokens, portal, cookie } = fixture();
    const { access_token } = await tokens();
    const browser = () => caller(portal.app, "demo")(cookie, "GET", "/api/auth/me");
    const timedBrowser = async () => {
      const start = performance.now();
      expect((await browser()).statusCode).toBe(200);
      return performance.now() - start;
    };
    const baseline: number[] = [],
      loaded: number[] = [];
    for (let i = 0; i < 15; i++) baseline.push(await timedBrowser());
    for (let i = 0; i < 15; i++) {
      const [one, two, me] = await Promise.all([
        invoke(first.fetch, access_token),
        invoke(second.fetch, access_token),
        timedBrowser(),
      ]);
      loaded.push(me);
      expect([one.status, two.status]).toEqual([200, 200]);
    }
    const median = (samples: number[]) => samples.sort((a, b) => a - b)[7]!.toFixed(1);
    console.info("Browser median ms, baseline and loaded", median(baseline), median(loaded));
    expect((await invoke(second.fetch, access_token)).status).toBe(429);
  }, 60000);
  it("switches issuer by allowlist and disables protocol routes without disabling browser access", async () => {
    const { portal, cookie } = fixture();
    const path = "/.well-known/oauth-authorization-server";
    const production = await replica({
      ...portal,
      config: { ...portal.config, MCP_AGENCIES: ["beta"] },
    });
    const off = await replica({ ...portal, config: { ...portal.config, MCP_PILOT: false } });
    try {
      expect((await production.fetch(path)).status).toBe(404);
      const issuer = "https://beta.cpsdesk.test";
      expect(await (await production.fetch(issuer + path)).json()).toMatchObject({ issuer });
      expect((await off.fetch(path)).status).toBe(404);
      expect((await invoke(off.fetch, "")).status).toBe(404);
      expect((await off.fetch("/api/auth/me", { headers: { cookie } })).status).toBe(200);
    } finally {
      await Promise.all([production.close(), off.close()]);
    }
  });
}
