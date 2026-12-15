import { afterAll, beforeAll, expect, it } from "vitest";
import { connectionPolicy } from "@cpsdesk/contracts";
import type { Pair } from "../support/mcp/fixture";
import { clientId } from "../support/mcp/oauth/issuer";
import { allowApps } from "../support/mcp/policy";
import { replica } from "../support/mcp/replica";
import { staticGrant } from "../support/mcp/static-grant";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

type Server = Awaited<ReturnType<typeof replica>>;
const settings = "/api/settings/connected-apps";
let portal: TestApp;
let original: Server;

beforeAll(async () => {
  portal = await startTestApp({ pilot: "multi", redis: true });
  for (const host of ["acme", "beta"]) await allowApps(portal, [clientId], host);
  original = await replica(portal);
});

afterAll(async () => {
  await original?.close();
  await portal?.close();
});

async function connect(host: "acme" | "beta") {
  const cookie = await signIn(portal.app, host);
  const grant = await staticGrant(original, host, cookie);
  const get = (server: Server, path: string) =>
    server.fetch(grant.issuer + path, { headers: { cookie } });
  return {
    ...grant,
    cookie,
    get,
    policy: async (server: Server) =>
      connectionPolicy.parse(await (await get(server, settings)).json()),
  };
}

it("withdraws the latest agency without reviving its grant or interrupting the prior agency", async () => {
  const prior = await connect("acme");
  const latest = await connect("beta");
  const unchanged = await prior.policy(original);
  const { revision } = await latest.policy(original);
  const closed = await original.fetch(latest.issuer + settings, {
    method: "PUT",
    headers: { cookie: latest.cookie, origin: latest.issuer, "content-type": "application/json" },
    body: JSON.stringify({ revision, staffEnabled: false, applications: [] }),
  });
  expect(closed.status).toBe(200);
  expect((await latest.call(original)).status).toBe(401);
  expect((await latest.refresh(original)).status).toBe(400);

  const reduced = await replica({
    ...portal,
    config: { ...portal.config, MCP_AGENCIES: ["acme"] },
  });
  try {
    for (const path of [
      "/.well-known/oauth-authorization-server",
      "/.well-known/oauth-protected-resource",
      "/.well-known/oauth-protected-resource/api/mcp",
      "/api/oauth/authorize",
      settings,
    ]) {
      expect((await latest.get(reduced, path)).status).toBe(404);
    }
    expect((await latest.call(reduced)).status).toBe(404);
    expect((await latest.refresh(reduced)).status).toBe(404);
    for (const agency of [prior, latest]) {
      expect((await agency.get(reduced, "/api/auth/me")).status).toBe(200);
    }
    expect(await prior.policy(reduced)).toEqual(unchanged);
    expect((await prior.call(reduced)).status).toBe(200);
    const refreshed = await prior.refresh(reduced);
    expect(refreshed.status).toBe(200);
    const rotated = (await refreshed.json()) as Pair;
    const call = await prior.call(reduced, rotated.access_token);
    expect(await call.json()).toHaveProperty("result.structuredContent.agency", "Acme Agency");
    // A replica that still lists both hosts must honor durable withdrawal as well.
    expect((await latest.policy(original)).staffEnabled).toBe(false);
    expect((await latest.call(original)).status).toBe(401);
    expect((await latest.refresh(original)).status).toBe(400);
    expect((await prior.call(original, rotated.access_token)).status).toBe(200);
  } finally {
    await reduced.close();
  }
});
