import { caller, signInAs } from "../../support/people";
import { it, expect } from "vitest";
import { approvedCode } from "../../support/mcp/oauth/authorization";
import { clientId } from "../../support/mcp/oauth/issuer";
import { exchange, invoke } from "../../support/mcp/requests";
import { type McpFixture, type Pair } from "../../support/mcp/fixture";

export function grantsCases(fixture: McpFixture) {
  it("rotates refresh tokens and denies access after replay", async () => {
    const { first, second, tokens } = fixture();
    const { refresh_token } = await tokens();
    const payload = { grant_type: "refresh_token", refresh_token };
    const next = (await (await exchange(second.fetch, payload)).json()) as Pair;
    expect(next.refresh_token).toBeTruthy();
    expect(next.refresh_token).not.toEqual(refresh_token);
    expect((await exchange(first.fetch, payload)).status).toBe(400);
    expect((await invoke(second.fetch, next.access_token)).status).toBe(401);
  });

  it("revokes a bearer on the next call", async () => {
    const { first, second, tokens } = fixture();
    const { access_token: token, refresh_token } = await tokens();
    const reply = await first.fetch("/api/oauth/revoke", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token, client_id: clientId }),
    });
    expect(reply.status).toBe(200);
    expect((await invoke(second.fetch, token)).status).toBe(401);
    expect(
      (await exchange(second.fetch, { grant_type: "refresh_token", refresh_token })).status,
    ).toBe(400);
  });

  it("allows a code exchange only once across replicas", async () => {
    const { first, second, cookie } = fixture();
    const code = await approvedCode(first.fetch, cookie);
    const replies = await Promise.all([exchange(first.fetch, code), exchange(second.fetch, code)]);
    expect(replies.map((r) => r.status).sort()).toEqual([200, 400]);
  });

  it("uses the bearer identity even with a Director cookie and blocks deactivated staff", async () => {
    const { first, second, cookie, portal, tokens } = fixture();
    const admin = await signInAs(portal.app, "admin", "demo");
    const call = caller(portal.app, "demo");
    const { id, name } = (await call(admin, "GET", "/api/auth/me")).json();
    const { access_token, refresh_token } = await tokens(admin);
    const reply = await (await invoke(first.fetch, access_token, { headers: { cookie } })).json();
    expect(reply).toMatchObject({ result: { structuredContent: { displayName: name } } });
    const off = await call(cookie, "PUT", "/api/settings/staff/" + id + "/active", {
      active: false,
    });
    expect(off.json().status).toBe("deactivated");
    expect((await invoke(second.fetch, access_token)).status).toBe(401);
    await call(cookie, "PUT", "/api/settings/staff/" + id + "/active", { active: true });
    expect((await invoke(first.fetch, access_token)).status).toBe(401);
    expect(
      (await exchange(first.fetch, { grant_type: "refresh_token", refresh_token })).status,
    ).toBe(400);
  });
}
