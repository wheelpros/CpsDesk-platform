import { afterAll, expect, it, vi } from "vitest";
import { connectionPolicy, registrationStatus } from "@cpsdesk/contracts";
import { auditEvents, eq, oauthClients, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../src/core/database/database.module";
import { approveDocument } from "../../../src/modules/oauth/cimd/document";
import { DocumentTransport } from "../../../src/modules/oauth/cimd/transport";
import { OAuthRedis, oauthKey } from "../../../src/modules/oauth/provider/oauth-redis";
import { ClientsRepository } from "../../../src/modules/oauth/registrations/clients.repository";
import { mcpFixture, type Pair } from "../support/mcp/fixture";
import { authorize } from "../support/mcp/oauth/authorization";
import { hostedDocuments } from "../support/mcp/oauth/hosted-documents";
import { issuer } from "../support/mcp/oauth/issuer";
import { exchange, invoke } from "../support/mcp/requests";
import { replica } from "../support/mcp/replica";
import { agencyIdOf } from "../support/people";
import { signIn } from "../support/test-app";

const fixture = mcpFixture(true);
const doc = hostedDocuments.ChatGPT;
const path = "/api/settings/connected-apps/registration-status";
const transport = vi
  .spyOn(DocumentTransport.prototype, "retrieve")
  .mockResolvedValue({ body: doc, ttl: 300 });
afterAll(() => {
  transport.mockRestore();
});

async function readStatus(
  server: ReturnType<typeof fixture>["first"],
  cookie: string,
  origin = issuer,
) {
  const reply = await server.fetch(origin + path, { headers: { cookie } });
  expect(reply.status).toBe(200);
  expect(reply.headers.get("cache-control")).toContain("no-store");
  return registrationStatus.parse(await reply.json());
}

async function selectApps(
  server: ReturnType<typeof fixture>["first"],
  cookie: string,
  applications: string[],
) {
  const url = "/api/settings/connected-apps";
  const { revision } = connectionPolicy.parse(
    await (await server.fetch(url, { headers: { cookie } })).json(),
  );
  const reply = await server.fetch(url, {
    method: "PUT",
    headers: { cookie, origin: issuer, "content-type": "application/json" },
    body: JSON.stringify({
      revision,
      staffEnabled: true,
      applications: applications.map((id) => ({ id, access: [] })),
    }),
  });
  expect(reply.status).toBe(200);
}

it("keeps registration and management closed for both discovery modes and unknown hosts", async () => {
  const { first, cookie, portal } = fixture();
  const off = await replica({ ...portal, config: { ...portal.config, MCP_OAUTH_CIMD: false } });
  try {
    for (const server of [first, off]) {
      const metadata = await (await server.fetch("/.well-known/oauth-authorization-server")).json();
      expect(metadata).not.toHaveProperty("registration_endpoint");
      for (const route of ["/api/oauth/register", "/reg", "/api/oauth/register/client"]) {
        expect(
          (
            await server.fetch(route, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: "{}",
            })
          ).status,
        ).toBe(404);
      }
      for (const id of [
        "https://gemini.google/example.json",
        "https://grok.com/example.json",
        "https://muse.ai/example.json",
        "https://chatgpt.com/other.json",
      ]) {
        await expect(authorize(server.fetch, cookie, "allow", { clientId: id })).rejects.toThrow();
      }
    }
    expect(transport).not.toHaveBeenCalled();
    expect((await readStatus(off, cookie)).enabled).toBe(false);
  } finally {
    await off.close();
  }
});

it("isolates Director reads and keeps suspension terminal across retirement and static recovery", async () => {
  const { portal, first, second, cookie, tokens } = fixture();
  const agency = await agencyIdOf(portal.app, "demo");
  const clients = portal.app.get(ClientsRepository);
  const approved = approveDocument(doc.client_id, doc)!;
  const state = async () => (await readStatus(second, cookie)).applications[0]!.status;
  const initial = await readStatus(first, cookie);
  expect(initial).toEqual({
    enabled: true,
    applications: [
      { applicationId: "cpsdesk-chatgpt", status: "unregistered" },
      { applicationId: "cpsdesk-claude", status: "unregistered" },
    ],
  });
  const { error, ...proof } = await authorize(first.fetch, cookie, "allow", {
    clientId: doc.client_id,
  });
  expect(error).toBeNull();
  const reply = await exchange(second.fetch, { ...proof, grant_type: "authorization_code" });
  expect(reply.status).toBe(200);
  const pair = (await reply.json()) as Pair;
  const current = await clients.documentState(agency, doc.client_id);
  expect(await state()).toBe("active");
  const beta = await replica({ ...portal, config: { ...portal.config, MCP_AGENCIES: ["beta"] } });
  try {
    const betaCookie = await signIn(portal.app, "beta");
    expect(await readStatus(beta, betaCookie, "https://beta.cpsdesk.test")).toEqual(initial);
    expect((await beta.fetch(path, { headers: { cookie } })).status).toBe(404);
  } finally {
    await beta.close();
  }
  // A display-only refresh must preserve the concrete binding and all grants.
  await portal.app.get(OAuthRedis).client.del(oauthKey(agency, "cimd", doc.client_id));
  transport.mockResolvedValueOnce({ body: { ...doc, client_name: "A different label" }, ttl: 300 });
  expect((await authorize(first.fetch, cookie, "deny", { clientId: doc.client_id })).error).toBe(
    "access_denied",
  );
  expect(await clients.documentState(agency, doc.client_id)).toEqual(current);
  expect((await invoke(second.fetch, pair.access_token)).status).toBe(200);
  await clients.deactivate(agency, doc.client_id, "suspended");
  await selectApps(first, cookie, ["cpsdesk-claude"]);
  await selectApps(second, cookie, ["cpsdesk-chatgpt", "cpsdesk-claude"]);
  expect(await state()).toBe("suspended");
  await expect(clients.persist(agency, approved)).rejects.toThrow();
  await expect(
    authorize(second.fetch, cookie, "allow", { clientId: doc.client_id }),
  ).rejects.toThrow();
  expect((await invoke(first.fetch, pair.access_token)).status).toBe(401);
  await Promise.all([
    clients.deactivate(agency, doc.client_id, "revoked"),
    clients.deactivate(agency, doc.client_id, "revoked"),
  ]);
  expect(await state()).toBe("revoked");
  await expect(clients.persist(agency, approved)).rejects.toThrow();
  const fresh = await tokens();
  expect((await invoke(second.fetch, fresh.access_token)).status).toBe(200);
  expect((await invoke(second.fetch, pair.access_token)).status).toBe(401);
  expect(transport).toHaveBeenCalledTimes(2);
  await withTenant(portal.app.get<Db>(DB), agency, async (tx) => {
    const rows = await tx.select().from(oauthClients);
    expect(rows).toMatchObject([
      { id: current!.registrationId, status: "revoked", revokedAt: expect.any(Date) },
    ]);
    const events = await tx
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.targetId, current!.registrationId));
    expect(events.map((e) => e.action).sort()).toEqual([
      "connected_app.client_registered",
      "connected_app.client_revoked",
      "connected_app.client_suspended",
    ]);
  });
});

it("hides pilot and discovery routes after a master rollback and preserves ordinary sign-in", async () => {
  const { portal, cookie } = fixture();
  const off = await replica({ ...portal, config: { ...portal.config, MCP_PILOT: false } });
  try {
    for (const route of [
      path,
      "/.well-known/oauth-authorization-server",
      "/.well-known/oauth-protected-resource/api/mcp",
      "/api/oauth/authorize",
    ]) {
      expect((await off.fetch(route, { headers: { cookie } })).status).toBe(404);
    }
    expect((await invoke(off.fetch, "")).status).toBe(404);
    expect((await off.fetch("/api/auth/me", { headers: { cookie } })).status).toBe(200);
  } finally {
    await off.close();
  }
});

it("reports a mismatched stored digest without trying to repair it or loading a URL", async () => {
  const { portal, first, cookie } = fixture();
  const agencyId = await agencyIdOf(portal.app, "demo");
  const { client_id } = hostedDocuments.Claude;
  const approved = approveDocument(client_id, hostedDocuments.Claude)!;
  const calls = transport.mock.calls.length;
  await withTenant(portal.app.get<Db>(DB), agencyId, async (tx) => {
    await tx.insert(oauthClients).values({ ...approved, agencyId, digest: "0".repeat(64) });
  });
  const result = await readStatus(first, cookie);
  expect(
    result.applications.find((app) => app.applicationId === approved.applicationId)?.status,
  ).toBe("invalid");
  await expect(
    authorize(first.fetch, cookie, "allow", { client: "Claude", clientId: client_id }),
  ).rejects.toThrow();
  expect(transport).toHaveBeenCalledTimes(calls);
});
