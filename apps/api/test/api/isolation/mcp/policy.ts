import { afterEach, expect, it } from "vitest";
import { type McpFixture, type Pair } from "../../support/mcp/fixture";
import { approvedCode, authorize } from "../../support/mcp/oauth/authorization";
import { allowApps } from "../../support/mcp/policy";
import { exchange, invoke } from "../../support/mcp/requests";

const onlyClaude = ["cpsdesk-claude"];

export function policyCases(fixture: McpFixture) {
  afterEach(() => allowApps(fixture().portal));

  it("offers no approval for an app the agency has not allowed", async () => {
    const { first, portal, cookie } = fixture();
    await allowApps(portal, onlyClaude);
    await expect(authorize(first.fetch, cookie)).rejects.toThrow("(403)");
    expect((await authorize(first.fetch, cookie, "deny")).error).toBe("access_denied");
  });

  it("refuses a consent screen opened before the policy changed", async () => {
    const { first, portal, cookie } = fixture();
    const change = () => allowApps(portal);
    await expect(
      authorize(first.fetch, cookie, "allow", { beforeDecision: change }),
    ).rejects.toThrow("(403)");
  });

  it("closes tokens, refresh and unused codes on both replicas once an app is removed", async () => {
    const { first, second, portal, cookie, tokens } = fixture();
    const { access_token: token, refresh_token } = await tokens();
    const unused = await approvedCode(first.fetch, cookie);

    await allowApps(portal, onlyClaude);

    for (const replica of [first, second]) {
      expect((await invoke(replica.fetch, token)).status).toBe(401);
    }
    const refresh = await exchange(second.fetch, { grant_type: "refresh_token", refresh_token });
    expect(refresh.status).toBe(400);
    const late = await exchange(first.fetch, unused);
    expect(((await late.json()) as Pair).access_token).toBeUndefined();
  });
}
