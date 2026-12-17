import { randomUUID } from "node:crypto";
import {
  auditEvents,
  and,
  isNull,
  sessions,
  createDb,
  eq,
  oauthClients,
  oauthGrants,
  sql,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { expect, it } from "vitest";
import { DB } from "../../../src/core/database/database.module";
import { PolicyRepository } from "../../../src/modules/connected-apps/policy/policy.repository";
import { GrantsRepository } from "../../../src/modules/connected-apps/grants/grants.repository";
import { consentRecord } from "../../../src/modules/connected-apps/grants/stored-consent";
import { GrantBindings } from "../../../src/modules/oauth/provider/grant-bindings";
import { oauthKey, OAuthRedis } from "../../../src/modules/oauth/provider/oauth-redis";
import { sharedStorage } from "../../../src/modules/oauth/provider/redis-adapter";
import { ClientsRepository } from "../../../src/modules/oauth/registrations/clients.repository";
import { mcpFixture, type Pair } from "../support/mcp/fixture";
import { authorize } from "../support/mcp/oauth/authorization";
import { clientId as staticId, redirect } from "../support/mcp/oauth/issuer";
import { replica } from "../support/mcp/replica";
import { exchange, invoke } from "../support/mcp/requests";
import { agencyIdOf } from "../support/people";

const fixture = mcpFixture();
const metadata = (client_id: string) => ({
  client_id,
  client_name: "Untrusted label",
  redirect_uris: [redirect],
  token_endpoint_auth_method: "none" as const,
  grant_types: ["authorization_code", "refresh_token"],
  response_types: ["code"] as const,
});
async function storage(tenant = "demo") {
  const {
    portal: { app },
  } = fixture();
  const agencyId = await agencyIdOf(app, tenant);
  const clients = app.get(ClientsRepository);
  const redis = app.get(OAuthRedis).client;
  const adapter = await sharedStorage(redis, agencyId, app.get(GrantBindings), clients);
  return { agencyId, clients, redis, adapter, records: adapter("Client"), db: app.get<Db>(DB) };
}
async function issue(clientId: string) {
  const { first, second, cookie } = fixture();
  const { error, ...proof } = await authorize(first.fetch, cookie, "allow", { clientId });
  expect(error).toBeNull();
  const reply = await exchange(second.fetch, { ...proof, grant_type: "authorization_code" });
  expect(reply.status).toBe(200);
  return (await reply.json()) as Pair;
}
const refresh = (client_id: string, pair: Pair) => ({
  grant_type: "refresh_token",
  client_id,
  refresh_token: pair.refresh_token,
});

it("persists public metadata without TTL, isolates duplicates and leaves expiring models in Redis", async () => {
  const { agencyId, db, redis, records, adapter } = await storage();
  const beta = await storage("beta");
  const id = "durable";
  const save = () => records.upsert(id, { ...metadata(id), scope: "whoami" });
  await Promise.all([save(), save()]);
  await expect(
    records.upsert(id, { ...metadata(id), grant_types: ["authorization_code"] }),
  ).rejects.toThrow();
  expect(await redis.exists(oauthKey(agencyId, "Client", id))).toBe(0);
  await expect(adapter("AccessToken").upsert(id, {})).rejects.toThrow(/expiring/);
  expect(await records.find(id)).toEqual({ ...metadata(id), client_name: "OAuth client" });
  expect(await beta.records.find(id)).toBeUndefined();
  await beta.records.upsert(id, metadata(id));
  await beta.records.destroy(id);
  expect(await records.find(id)).toBeDefined();
  expect(await beta.records.find(id)).toBeUndefined();
  await withTenant(db, agencyId, async (tx) => {
    const [client] = await tx.select().from(oauthClients).where(eq(oauthClients.clientId, id));
    const events = await tx.select().from(auditEvents).where(eq(auditEvents.targetId, client!.id));
    expect(events.map((e) => e.action)).toEqual(["connected_app.client_registered"]);
    expect(JSON.stringify(events)).not.toContain(id);
    expect(JSON.stringify([client, events])).not.toContain("Untrusted label");
    expect(JSON.stringify(events)).not.toContain(redirect);
    expect(client!.lastUsedAt).toBeNull();
  });
});

it("never resolves a CIMD snapshot through the provider or exposes registration", async () => {
  const { agencyId, db, records } = await storage();
  const id = "https://chatgpt.com/oauth/client.json";
  await withTenant(db, agencyId, (tx) =>
    tx.insert(oauthClients).values({
      agencyId,
      clientId: id,
      applicationId: staticId,
      method: "cimd",
      label: "OAuth client",
      metadata: { redirectUri: redirect, refresh: true },
      digest: "a".repeat(64),
    }),
  );
  expect(await records.find(id)).toBeUndefined();
  const { first } = fixture();
  expect((await first.fetch("/api/oauth/register", { method: "POST" })).status).toBe(404);
});

it("binds a grant to one registration, even across replicas and a fresh issuer", async () => {
  const { agencyId, db, records } = await storage();
  const { portal, user, first, second, tokens } = fixture();
  const id = "approved";
  const sibling = "sibling";
  for (const key of [id, sibling]) await records.upsert(key, metadata(key));
  const pair = await issue(id);
  const fixed = await tokens();
  const client = await portal.app.get(ClientsRepository).find(agencyId, id);
  const grants = portal.app.get(GrantsRepository);
  const [bound, legacy] = await withTenant(db, agencyId, async (tx) => {
    const rows = await tx.select().from(oauthGrants);
    return [
      rows.find((g) => g.registrationId === client?.registrationId)!,
      rows.find((g) => !g.registrationId)!,
    ];
  });
  const eligible = (providerHash: string, clientId: string, accountId = user.id) =>
    grants.eligible(agencyId, { accountId, clientId, providerHash });
  expect(await eligible(bound!.providerHash, id)).toBe(true);
  expect(await eligible(bound!.providerHash, sibling)).toBe(false);
  expect(await eligible(bound!.providerHash, id, randomUUID())).toBe(false);
  expect(await eligible(bound!.providerHash, staticId)).toBe(false);
  expect(await eligible(legacy!.providerHash, id)).toBe(false);
  expect((await exchange(first.fetch, refresh(sibling, pair))).status).toBe(400);
  const restarted = await replica(portal);
  try {
    expect((await invoke(restarted.fetch, pair.access_token)).status).toBe(200);
    const reply = await exchange(restarted.fetch, refresh(id, pair));
    expect(reply.status).toBe(200);
    const rotated = (await reply.json()) as Pair;
    await Promise.all([records.destroy(id), records.destroy(id)]);
    await expect(records.upsert(id, metadata(id))).rejects.toThrow();
    for (const server of [first, second, restarted])
      expect((await invoke(server.fetch, rotated.access_token)).status).toBe(401);
    expect([400, 401]).toContain((await exchange(second.fetch, refresh(id, rotated))).status);
    expect((await invoke(first.fetch, fixed.access_token)).status).toBe(200);
    expect(await records.find(sibling)).toBeDefined();
    await withTenant(db, agencyId, async (tx) => {
      const [row] = await tx.select().from(oauthClients).where(eq(oauthClients.clientId, id));
      expect(row).toMatchObject({
        status: "revoked",
        lastUsedAt: expect.any(Date),
        revokedAt: expect.any(Date),
      });
      const events = await tx.select().from(auditEvents).where(eq(auditEvents.targetId, row!.id));
      expect(events.filter((e) => e.action === "connected_app.client_revoked")).toHaveLength(1);
      const [grant] = await tx.select().from(oauthGrants).where(eq(oauthGrants.id, bound!.id));
      expect(grant!.revokedAt).toBeInstanceOf(Date);
    });
  } finally {
    await restarted.close();
  }
});

it("denies stale approval and rolls back suspension with its audit record", async () => {
  const { agencyId, clients, records } = await storage();
  const { portal, first, second, cookie } = fixture();
  const id = "suspend";
  await records.upsert(id, metadata(id));
  const pair = await issue(id);
  const owner = createDb(portal.database.ownerUrl);
  try {
    await owner.db.execute(sql`revoke insert on audit_events from cps_app`);
    await expect(clients.deactivate(agencyId, id, "suspended")).rejects.toThrow();
    await expect(records.upsert("rollback", metadata("rollback"))).rejects.toThrow();
  } finally {
    await owner.db.execute(sql`grant insert on audit_events to cps_app`);
    await owner.pool.end();
  }
  expect(await records.find("rollback")).toBeUndefined();
  expect((await invoke(second.fetch, pair.access_token)).status).toBe(200);
  await expect(
    authorize(first.fetch, cookie, "allow", {
      clientId: id,
      beforeDecision: () => clients.deactivate(agencyId, id, "suspended"),
    }),
  ).rejects.toThrow(/403/);
  expect((await invoke(first.fetch, pair.access_token)).status).toBe(401);
  expect(await records.find(id)).toBeUndefined();
  await expect(records.upsert(id, metadata(id))).rejects.toThrow();
  await records.destroy(id);
});

it("never issues refresh credentials for a code-only registration", async () => {
  const { records } = await storage();
  const id = "code-only";
  await records.upsert(id, { ...metadata(id), grant_types: ["authorization_code"] });
  const pair = await issue(id);
  expect(pair).not.toHaveProperty("refresh_token");
  expect((await invoke(fixture().first.fetch, pair.access_token)).status).toBe(200);
});

it("serializes approval against revocation and refuses mismatched or stale identities", async () => {
  const { agencyId, db, records, clients } = await storage();
  const {
    portal: { app },
    user,
  } = fixture();
  const id = "approval-race";
  await records.upsert(id, metadata(id));
  const client = await clients.find(agencyId, id);
  if (!client) throw new Error("Missing registration");
  const [session] = await withTenant(db, agencyId, (tx) =>
    tx
      .select()
      .from(sessions)
      .where(and(eq(sessions.userId, user.id), isNull(sessions.revokedAt)))
      .limit(1),
  );
  const { revision } = await app.get(PolicyRepository).current(agencyId);
  const approve = (
    registrationId: string | null,
    digest = client.digest,
    profileVersion: number = client.profileVersion,
  ) =>
    app.get(GrantBindings).bind(
      agencyId,
      randomUUID(),
      {
        accountId: user.id,
        sessionId: session!.id,
        client: { ...client, registrationId, digest, profileVersion },
        consent: consentRecord({}),
      },
      revision,
      { userId: user.id, via: "browser", ipAddress: null, requestId: null },
    );
  for (const mismatch of [null, randomUUID()]) {
    await expect(approve(mismatch)).rejects.toThrow(/Forbidden/);
  }
  await expect(approve(client.registrationId, "0".repeat(64))).rejects.toThrow(/Forbidden/);
  await expect(approve(client.registrationId, client.digest, 2)).rejects.toThrow(/Forbidden/);
  // Either approval loses the lock race or revocation sees and closes the committed grant.
  await Promise.all([
    approve(client.registrationId).catch((error: unknown) =>
      expect(error).toMatchObject({ status: 403 }),
    ),
    records.destroy(id),
  ]);
  await expect(approve(client.registrationId)).rejects.toThrow(/Forbidden/);
  const live = await withTenant(db, agencyId, (tx) =>
    tx
      .select()
      .from(oauthGrants)
      .where(
        and(eq(oauthGrants.registrationId, client.registrationId), isNull(oauthGrants.revokedAt)),
      ),
  );
  expect(live).toEqual([]);
});
