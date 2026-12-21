import { afterAll, expect, it, vi } from "vitest";
import { DocumentTransport } from "../../../src/modules/oauth/cimd/transport";
import { mcpFixture, type Pair } from "../support/mcp/fixture";
import { authorize } from "../support/mcp/oauth/authorization";
import { exchange, invoke } from "../support/mcp/requests";
import { replica } from "../support/mcp/replica";
import { allowApps } from "../support/mcp/policy";

const fixture = mcpFixture(true);
const root = "https://mcp.cpsdesk.com/oauth/";
const transport = vi
  .spyOn(DocumentTransport.prototype, "retrieve")
  .mockImplementation(async (id) => {
    const app = id === root + "claude.json" ? "claude" : "chatgpt";
    return {
      body: {
        client_id: id,
        client_name: app,
        redirect_uris: [root + "callback/" + app],
        response_types: ["code"],
        grant_types: ["authorization_code", "refresh_token"],
        token_endpoint_auth_method: "none",
      },
      ttl: 300,
    };
  });
afterAll(() => {
  transport.mockRestore();
});

it.each(["claude", "chatgpt"])(
  "requires both the company switch and a separate approval for %s",
  async (app) => {
    const { portal, first, cookie } = fixture();
    const clientId = root + app + ".json";
    const options = { clientId, redirectUri: root + "callback/" + app };
    transport.mockClear();
    await expect(authorize(first.fetch, cookie, "allow", options)).rejects.toThrow();
    expect(transport).not.toHaveBeenCalled();
    portal.config.MCP_GATEWAY = true;
    const enabled = await replica(portal);
    try {
      await allowApps(portal, ["gateway-" + app]);
      const { error, ...proof } = await authorize(enabled.fetch, cookie, "allow", options);
      expect(error).toBeNull();
      const response = await exchange(enabled.fetch, {
        ...proof,
        grant_type: "authorization_code",
      });
      expect(response.status).toBe(200);
      const pair = (await response.json()) as Pair;
      expect((await invoke(enabled.fetch, pair.access_token)).status).toBe(200);
      expect((await invoke(first.fetch, pair.access_token)).status).toBe(401);
      expect(
        (
          await exchange(first.fetch, {
            grant_type: "refresh_token",
            client_id: clientId,
            refresh_token: pair.refresh_token,
          })
        ).status,
      ).not.toBe(200);
      await allowApps(portal, [app === "claude" ? "gateway-chatgpt" : "gateway-claude"]);
      expect((await invoke(enabled.fetch, pair.access_token)).status).toBe(401);
    } finally {
      await enabled.close();
      portal.config.MCP_GATEWAY = false;
    }
  },
);
