import {
  connectionPage,
  connectionPolicy,
  savedConnectionPolicy,
  staffConnectionPage,
} from "@cpsdesk/contracts";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { DocumentTransport } from "../../../src/modules/oauth/cimd/transport";
import { ClientsRepository } from "../../../src/modules/oauth/registrations/clients.repository";
import type { Pair } from "../support/mcp/fixture";
import { authorize } from "../support/mcp/oauth/authorization";
import { hostedDocuments } from "../support/mcp/oauth/hosted-documents";
import { clientId as staticId, redirect } from "../support/mcp/oauth/issuer";
import { allowApps, everyApp } from "../support/mcp/policy";
import { replica } from "../support/mcp/replica";
import { exchange, invoke } from "../support/mcp/requests";
import { agencyIdOf } from "../support/people";
import { hostOf, signIn, startTestApp, type TestApp } from "../support/test-app";

type Server = Awaited<ReturnType<typeof replica>>;
type Host = "acme" | "beta";
const hosts: Host[] = ["acme", "beta"];
const dcrId = "registered-earlier";
const settings = "/api/settings/connected-apps";
const issuerOf = (host: Host) => "https://" + hostOf(host);

const transport = vi
  .spyOn(DocumentTransport.prototype, "retrieve")
  .mockResolvedValue({ body: hostedDocuments.ChatGPT, ttl: 300 });
let portal: TestApp;
let direct: Server;
let gateway: Server;
const cookies = {} as Record<Host, string>;

beforeAll(async () => {
  portal = await startTestApp({ pilot: "multi", redis: true });
  portal.config.MCP_OAUTH_CIMD = true;
  direct = await replica(portal);
  gateway = await replica({ ...portal, config: { ...portal.config, MCP_GATEWAY: true } });
  for (const host of hosts) cookies[host] = await signIn(portal.app, host);
  await portal.app.get(ClientsRepository).upsert(await agencyIdOf(portal.app, "acme"), dcrId, {
    client_id: dcrId,
    redirect_uris: [redirect],
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
  });
});
beforeEach(async () => {
  // Both routes stay approved, so a refusal comes from the client and not from the policy.
  for (const host of hosts)
    await allowApps(portal, [...everyApp, "gateway-chatgpt", "gateway-claude"], host);
});
afterAll(async () => {
  await Promise.all([direct?.close(), gateway?.close()]);
  await portal?.close();
  transport.mockRestore();
});

function token(server: Server, host: Host, fields: Record<string, string>) {
  const issuer = issuerOf(host);
  return exchange((url, init) => server.fetch(new URL(url, issuer), init), {
    resource: issuer + "/api/mcp",
    ...fields,
  });
}

function approve(send: Server["fetch"], host: Host, clientId: string) {
  return authorize(send, cookies[host], "allow", { issuer: issuerOf(host), clientId });
}

async function code(host: Host, clientId: string) {
  const { error, ...proof } = await approve(direct.fetch, host, clientId);
  expect(error).toBeNull();
  return { ...proof, grant_type: "authorization_code" };
}

async function connect(host: Host, clientId = staticId) {
  const reply = await token(direct, host, await code(host, clientId));
  expect(reply.status).toBe(200);
  return (await reply.json()) as Pair;
}

async function read(server: Server, host: Host, path: string) {
  const headers = { cookie: cookies[host] };
  const reply = await server.fetch(issuerOf(host) + path, { headers });
  expect(reply.status).toBe(200);
  return reply.json();
}

async function save(server: Server, host: Host, ids: string[]) {
  const { revision } = connectionPolicy.parse(await read(server, host, settings));
  const issuer = issuerOf(host);
  const reply = await server.fetch(issuer + settings, {
    method: "PUT",
    headers: { cookie: cookies[host], origin: issuer, "content-type": "application/json" },
    body: JSON.stringify({
      revision,
      staffEnabled: true,
      applications: ids.map((id) => ({ id, access: [] })),
    }),
  });
  expect(reply.status).toBe(200);
  return savedConnectionPolicy.parse(await reply.json());
}

it.each([
  ["static", staticId],
  ["hosted document", hostedDocuments.ChatGPT.client_id],
  ["stored registration", dcrId],
])("accepts a direct %s client only while the gateway is off", async (_, client_id) => {
  const pair = await connect("acme", client_id);
  const call = (server: Server, access: string) => invoke(server.fetch, access, { host: "acme" });
  expect((await call(direct, pair.access_token)).status).toBe(200);
  expect((await call(gateway, pair.access_token)).status).toBe(401);

  // No interaction starts, and one already open cannot be finished.
  await expect(approve(gateway.fetch, "acme", client_id)).rejects.toThrow(
    /No redirect at api \(4\d\d\)/,
  );
  const switched: Server["fetch"] = (url, init) =>
    (String(url).includes("/api/oauth/connect/") ? gateway : direct).fetch(url, init);
  await expect(approve(switched, "acme", client_id)).rejects.toThrow(/interaction \(403\)/);

  const pending = await code("acme", client_id);
  const refresh = { grant_type: "refresh_token", client_id, refresh_token: pair.refresh_token };
  for (const fields of [pending, refresh]) {
    expect([400, 401]).toContain((await token(gateway, "acme", fields)).status);
    // The refusal spent neither credential.
    expect((await token(direct, "acme", fields)).status).toBe(200);
  }
});

it("hides direct connections from every list once the gateway is on", async () => {
  await connect("acme");
  const before = connectionPolicy.parse(await read(direct, "acme", settings));
  expect(before.connections).toBeGreaterThan(0);
  const after = connectionPolicy.parse(await read(gateway, "acme", settings));
  expect(after).toMatchObject({ connections: 0, people: [] });
  expect(after.applications.map((app) => app.connections)).toEqual([0, 0]);
  for (const query of ["", "?applicationId=cpsdesk-chatgpt"]) {
    const list = await read(gateway, "acme", settings + "/connections" + query);
    expect(staffConnectionPage.parse(list).total).toBe(0);
  }
  const mine = connectionPage.parse(await read(gateway, "acme", "/api/me/connected-apps"));
  expect(mine.total).toBe(0);
});

it("ends direct connections on save without touching another agency", async () => {
  for (const host of hosts) await allowApps(portal, everyApp, host);
  const own = await connect("acme");
  const other = await connect("beta");
  const beta = await read(direct, "beta", settings);

  const { policy, disconnected } = await save(gateway, "acme", [staticId]);
  expect(policy.applications.map((app) => app.allowed)).toEqual([true, false]);
  // They had already stopped working when the gateway was switched on.
  expect(disconnected).toBe(0);

  // Approving the direct route again does not bring the ended connection back.
  await save(direct, "acme", everyApp);
  expect((await invoke(direct.fetch, own.access_token, { host: "acme" })).status).toBe(401);
  const refresh = { grant_type: "refresh_token", client_id: staticId };
  const spent = await token(direct, "acme", { ...refresh, refresh_token: own.refresh_token });
  expect(spent.status).toBe(400);

  expect(await read(direct, "beta", settings)).toEqual(beta);
  expect((await invoke(direct.fetch, other.access_token, { host: "beta" })).status).toBe(200);
  const kept = await token(direct, "beta", { ...refresh, refresh_token: other.refresh_token });
  expect(kept.status).toBe(200);
});
