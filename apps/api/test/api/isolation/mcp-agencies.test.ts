import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { activityPage, connectionPage, connectionPolicy } from "@cpsdesk/contracts";
import { DocumentTransport } from "../../../src/modules/oauth/cimd/transport";
import { ClientsRepository } from "../../../src/modules/oauth/registrations/clients.repository";
import { OAuthRedis, oauthKey } from "../../../src/modules/oauth/provider/oauth-redis";
import { authorizationRequest, authorize } from "../support/mcp/oauth/authorization";
import { hostedDocuments } from "../support/mcp/oauth/hosted-documents";
import { allowApps, everyApp } from "../support/mcp/policy";
import { replica } from "../support/mcp/replica";
import { exchange, invoke } from "../support/mcp/requests";
import type { Pair } from "../support/mcp/fixture";
import { agencyIdOf } from "../support/people";
import { hostOf, signIn, startTestApp, type TestApp } from "../support/test-app";

const clients = hostedDocuments.ChatGPT;
const client_id = clients.client_id;
const transport = vi
  .spyOn(DocumentTransport.prototype, "retrieve")
  .mockImplementation(async (id) => {
    if (id !== client_id) throw new Error("Unexpected document");
    return { body: clients, ttl: 300 };
  });
let portal: TestApp;
type Server = Awaited<ReturnType<typeof replica>>;
let first: Server;
let second: Server;
const originOf = (host: string) => "https://" + hostOf(host);

beforeAll(async () => {
  portal = await startTestApp({ pilot: "multi", redis: true });
  portal.config.MCP_OAUTH_CIMD = true;
  for (const host of ["acme", "beta"]) await allowApps(portal, everyApp, host);
  first = await replica(portal);
  second = await replica(portal);
});
afterAll(async () => {
  await Promise.all([first?.close(), second?.close()]);
  await portal?.close();
  transport.mockRestore();
});

it.each(["acme", "beta"])("binds the complete discovery chain to %s", async (host) => {
  const issuer = originOf(host);
  const resource = issuer + "/api/mcp";
  const path = "/.well-known/oauth-protected-resource";
  const challenge = await invoke(first.fetch, "", { host });
  expect(challenge.status).toBe(401);
  expect(challenge.headers.get("www-authenticate")).toBe(
    'Bearer resource_metadata="' + issuer + path + '/api/mcp", scope="whoami"',
  );
  for (const suffix of [path, path + "/api/mcp"]) {
    const reply = await second.fetch(issuer + suffix);
    expect(await reply.json()).toEqual({
      resource,
      authorization_servers: [issuer],
      scopes_supported: ["whoami"],
      bearer_methods_supported: ["header"],
    });
  }
  const metadata = await first.fetch(issuer + "/.well-known/oauth-authorization-server");
  expect(await metadata.json()).toEqual({
    issuer,
    authorization_endpoint: issuer + "/api/oauth/authorize",
    token_endpoint: issuer + "/api/oauth/token",
    revocation_endpoint: issuer + "/api/oauth/revoke",
    token_endpoint_auth_methods_supported: ["none"],
    revocation_endpoint_auth_methods_supported: ["none"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    response_types_supported: ["code"],
    scopes_supported: ["whoami"],
    code_challenge_methods_supported: ["S256"],
    authorization_response_iss_parameter_supported: true,
    client_id_metadata_document_supported: true,
  });
});

it("resumes only the pending agency interaction and uses its own brand", async () => {
  const issuer = originOf("beta");
  const { url } = authorizationRequest("ChatGPT", issuer);
  const start = await first.fetch(url);
  const interaction = new URL(start.headers.get("location")!, issuer);
  expect(interaction.pathname).toMatch(/^\/api\/oauth\/connect\//);
  const jar = start.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const signedOut = await second.fetch(interaction.href + "?redirect=https://example.org", {
    headers: { cookie: jar },
  });
  expect(signedOut.status).toBe(302);
  expect(signedOut.headers.get("cache-control")).toBe("no-store");
  expect(signedOut.headers.get("location")).toBe(
    "/sign-in?" + new URLSearchParams({ redirect: interaction.pathname }),
  );
  expect((await first.fetch(interaction)).status).toBe(404);
  const foreign = await first.fetch(originOf("acme") + interaction.pathname, {
    headers: { cookie: jar },
  });
  expect(foreign.status).toBe(404);

  const cookie = await signIn(portal.app, "beta");
  const consent = await first.fetch(interaction, {
    headers: { cookie: cookie + "; " + jar, "accept-language": "ar" },
  });
  expect(consent.status).toBe(200);
  const html = await consent.text();
  expect(html).toContain("<bdi>استوديو بيتا</bdi>");
  expect(html).toContain("#0f766e");
  expect(html).not.toContain("/api/agency/logo");
  expect(html).not.toContain("Acme Agency");
});

it("keeps a real excluded portal available without pilot routes", async () => {
  const cookie = await signIn(portal.app, "demo");
  expect((await first.fetch("/api/auth/me", { headers: { cookie } })).status).toBe(200);
  for (const host of ["demo", "unknown"]) {
    expect((await invoke(second.fetch, "", { host })).status).toBe(404);
    for (const path of [
      "/.well-known/oauth-authorization-server",
      "/api/oauth/authorize",
      "/api/me/connected-apps",
    ]) {
      expect((await first.fetch(originOf(host) + path, { headers: { cookie } })).status).toBe(404);
    }
  }
});

function token(server: Server, issuer: string, fields: Record<string, string>) {
  return exchange((url, init) => server.fetch(new URL(url, issuer), init), {
    resource: issuer + "/api/mcp",
    client_id,
    ...fields,
  });
}

async function connect(host: "acme" | "beta", server: Server, peer: Server) {
  const issuer = originOf(host);
  const cookie = await signIn(portal.app, host);
  const { error, ...code } = await authorize(server.fetch, cookie, "allow", {
    issuer,
    clientId: client_id,
  });
  expect(error).toBeNull();
  const fields = { ...code, grant_type: "authorization_code" };
  const foreign = originOf(host === "acme" ? "beta" : "acme");
  expect((await token(peer, foreign, fields)).status).toBe(400);
  const result = await token(peer, issuer, fields);
  expect(result.status).toBe(200);
  const pair = (await result.json()) as Pair;
  const agency = await agencyIdOf(portal.app, host);
  const read = async (path: string) => {
    const reply = await peer.fetch(issuer + path, { headers: { cookie } });
    expect(reply.status).toBe(200);
    return reply.json();
  };
  return { host, agency, issuer, cookie, pair, read };
}

it("isolates the same hosted profile, policy, credentials and activity on two active issuers", async () => {
  const [a, b] = await Promise.all([
    connect("acme", first, second),
    connect("beta", second, first),
  ]);
  expect(transport).toHaveBeenCalledTimes(2);
  const registrations = portal.app.get(ClientsRepository);
  const state = (agency: string) => registrations.documentState(agency, client_id);
  const left = await state(a.agency);
  const right = await state(b.agency);
  expect(left?.registrationId).toBeTruthy();
  expect(right?.registrationId).toBeTruthy();
  expect(left?.registrationId).not.toBe(right?.registrationId);
  const redis = portal.app.get(OAuthRedis).client;
  const calls = await Promise.all([
    invoke(first.fetch, a.pair.access_token, { host: a.host }),
    invoke(second.fetch, b.pair.access_token, { host: b.host }),
  ]);
  for (const [own, other, call, name] of [
    [a, b, calls[0], "Acme Agency"],
    [b, a, calls[1], "Beta Studio"],
  ] as const) {
    expect(await call.json()).toHaveProperty("result.structuredContent.agency", name);
    const key = (id: string) => oauthKey(id, "AccessToken", own.pair.access_token);
    expect(await redis.exists(key(own.agency))).toBe(1);
    expect(await redis.exists(key(other.agency))).toBe(0);
    expect((await invoke(second.fetch, own.pair.access_token, { host: other.host })).status).toBe(
      401,
    );
    const refresh = { grant_type: "refresh_token", refresh_token: own.pair.refresh_token };
    expect((await token(first, other.issuer, refresh)).status).toBe(400);
    const activity = activityPage.parse(await own.read("/api/me/connected-apps/activity"));
    expect(activity.items).toMatchObject([
      { application: "ChatGPT", operation: "whoami", outcome: "success" },
    ]);
    const path = "/api/me/connected-apps";
    const mine = connectionPage.parse(await own.read(path));
    expect(mine.total).toBe(1);
    const remove = await first.fetch(other.issuer + path + "/" + mine.items[0]!.id, {
      method: "DELETE",
      headers: { cookie: other.cookie, origin: other.issuer },
    });
    expect(remove.status).toBe(404);
  }
  const settings = "/api/settings/connected-apps";
  const { revision } = connectionPolicy.parse(await a.read(settings));
  const change = await second.fetch(a.issuer + settings, {
    method: "PUT",
    headers: { cookie: a.cookie, origin: a.issuer, "content-type": "application/json" },
    body: JSON.stringify({ revision, staffEnabled: false, applications: [] }),
  });
  expect(change.status).toBe(200);
  expect((await invoke(first.fetch, a.pair.access_token, { host: a.host })).status).toBe(401);
  await registrations.deactivate(a.agency, client_id, "suspended");
  expect(await state(b.agency)).toEqual(right);
  expect(connectionPolicy.parse(await b.read(settings)).staffEnabled).toBe(true);
  const refreshed = await token(second, b.issuer, {
    grant_type: "refresh_token",
    refresh_token: b.pair.refresh_token,
  });
  expect(refreshed.status).toBe(200);
  const rotated = (await refreshed.json()) as Pair;
  expect((await invoke(first.fetch, rotated.access_token, { host: b.host })).status).toBe(200);
});
