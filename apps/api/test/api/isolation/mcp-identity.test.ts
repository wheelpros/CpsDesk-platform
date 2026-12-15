import { activityPage, connectionPage, connectionPolicy } from "@cpsdesk/contracts";
import { expect, it, vi } from "vitest";
import { hostedProfiles } from "../../../src/modules/oauth/profiles/hosted";
import { mcpFixture } from "../support/mcp/fixture";
import { approvedCode, authorizationRequest } from "../support/mcp/oauth/authorization";
import { clientId, issuer } from "../support/mcp/oauth/issuer";
import { exchange, invoke } from "../support/mcp/requests";
import { caller } from "../support/people";

// Change only the test issuer's client ID. Keep the production policy IDs and real stores.
vi.mock("../support/mcp/oauth/issuer", async (original) => ({
  ...(await original<typeof import("../support/mcp/oauth/issuer")>()),
  clientId: "test-oauth-identity",
}));
vi.mock("../../../src/modules/oauth/clients", async (original) => {
  const source = await original<typeof import("../../../src/modules/oauth/clients")>();
  const { clients } = source.registry;
  const registrations = clients.map((client) =>
    client.applicationId === "cpsdesk-chatgpt"
      ? { ...client, clientId: "test-oauth-identity" }
      : client,
  );
  return { ...source, registry: source.createRegistry(hostedProfiles, registrations) };
});

const fixture = mcpFixture();
const applicationId = "cpsdesk-chatgpt";

it("binds OAuth to the client while policy, grants and activity use the application", async () => {
  const { portal, cookie, tokens, first, second } = fixture();
  const call = caller(portal.app, "demo");
  const issued = await tokens();
  expect((await invoke(first.fetch, issued.access_token)).status).toBe(200);
  const connections = connectionPage.parse(
    (await call(cookie, "GET", "/api/me/connected-apps")).json(),
  );
  expect(connections.items[0]).toMatchObject({ applicationId, applicationName: "ChatGPT" });
  const history = activityPage.parse(
    (
      await call(cookie, "GET", "/api/me/connected-apps/activity?applicationId=" + applicationId)
    ).json(),
  );
  expect(history.items[0]).toMatchObject({ application: "ChatGPT", outcome: "success" });
  const policy = connectionPolicy.parse(
    (await call(cookie, "GET", "/api/settings/connected-apps")).json(),
  );
  expect(policy.applications.map((a) => a.id)).toEqual([applicationId, "cpsdesk-claude"]);
  expect(policy.applications[0]).toMatchObject({ allowed: true, connections: 1 });
  const refresh = {
    grant_type: "refresh_token",
    refresh_token: issued.refresh_token,
    client_id: clientId,
  };
  const renewed = await exchange(second.fetch, refresh);
  expect(renewed.status).toBe(200);
  const pair = (await renewed.json()) as { access_token: string; refresh_token: string };
  expect((await invoke(first.fetch, pair.access_token)).status).toBe(200);

  const disconnect = (id: string) =>
    portal.app.inject({
      method: "POST",
      url: "/api/settings/connected-apps/disconnect",
      headers: { cookie, host: new URL(issuer).host, origin: issuer },
      payload: { revision: policy.revision, target: "application", applicationId: id },
    });
  expect((await disconnect(clientId)).statusCode).toBe(404);
  expect((await disconnect(applicationId)).json()).toMatchObject({ disconnected: 1 });
  for (const replica of [first, second]) {
    expect((await invoke(replica.fetch, pair.access_token)).status).toBe(401);
  }
  const next = await exchange(first.fetch, { ...refresh, refresh_token: pair.refresh_token });
  expect(next.status).toBe(400);
});

it("does not accept the policy key as a client or let another client exchange the code", async () => {
  const { first, second, cookie } = fixture();
  const { url } = authorizationRequest("ChatGPT");
  url.searchParams.set("client_id", applicationId);
  const rejected = await first.fetch(url);
  expect(rejected.status).toBe(400);
  expect(rejected.headers.has("location")).toBe(false);
  const code = await approvedCode(first.fetch, cookie);
  const result = await exchange(second.fetch, { ...code, client_id: "cpsdesk-claude" });
  expect(result.status).toBe(400);
  expect(await result.json()).not.toHaveProperty("access_token");
});
