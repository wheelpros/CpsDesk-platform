import { eq, sql } from "drizzle-orm";
import { expect, it } from "vitest";
import { withTenant } from "../src/client";
import { oauthClients as clients, oauthGrants } from "../src/schema";
import { sessionIn } from "./support/oauth-grants";
import { postgresError } from "./support/postgres-error";
import { seededDatabase } from "./support/seeded-database";

const db = seededDatabase();
const client = {
  applicationId: "cpsdesk-claude",
  metadata: { redirectUri: "https://claude.ai/api/mcp/auth_callback", refresh: true },
  method: "dcr" as const,
  digest: "a".repeat(64),
  label: "OAuth client",
};
function insert(agencyId: string, clientId: string) {
  return withTenant(db.app.db, agencyId, (tx) =>
    tx
      .insert(clients)
      .values({ agencyId, ...client, clientId })
      .returning(),
  );
}

it("keeps IDs tenant-local, rejects missing context and serializes duplicate inserts", async () => {
  const results = await Promise.allSettled([insert(db.acme, "same"), insert(db.acme, "same")]);
  expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  const [foreign] = await insert(db.beta, "same");
  expect(await db.app.db.select().from(clients)).toEqual([]);
  const write = { agencyId: db.beta, ...client, clientId: "wrong" };
  expect(await postgresError(db.app.db.insert(clients).values(write))).toMatch(
    /row-level security/,
  );
  expect(
    await postgresError(withTenant(db.app.db, db.acme, (tx) => tx.insert(clients).values(write))),
  ).toMatch(/row-level security/);
  await withTenant(db.app.db, db.acme, async (tx) => {
    const target = eq(clients.id, foreign!.id);
    expect(await tx.select().from(clients).where(target)).toEqual([]);
    expect(await tx.update(clients).set({ status: "suspended" }).where(target).returning()).toEqual(
      [],
    );
  });
});

it("forbids changing identity, storing arbitrary metadata, deleting or reopening history", async () => {
  const [row] = await insert(db.acme, "history");
  const target = eq(clients.id, row!.id);
  const change = (values: Partial<typeof clients.$inferInsert>) =>
    withTenant(db.app.db, db.acme, (tx) =>
      tx.update(clients).set(values).where(target).returning(),
    );
  for (const values of [
    { clientId: "other" },
    { agencyId: db.beta },
    { applicationId: "other" },
    { digest: "b".repeat(64) },
    { metadata: {} },
    { method: "cimd" as const },
  ])
    expect(await postgresError(change(values))).toMatch(/permission denied/);
  const attempt = (metadata: unknown) =>
    withTenant(db.app.db, db.acme, (tx) =>
      tx.insert(clients).values({ agencyId: db.acme, ...client, clientId: "unsafe", metadata }),
    );
  for (const invalid of [
    { ...client.metadata, client_secret: "never" },
    { ...client.metadata, refresh: null },
    {},
    { redirectUri: "https://example.test", refresh: true },
  ])
    expect(await postgresError(attempt(invalid))).toMatch(/oauth_clients_metadata/);
  expect(await postgresError(insert(db.acme, "cpsdesk-chatgpt"))).toMatch(/oauth_clients_identity/);
  expect(await change({ status: "suspended" })).toHaveLength(1);
  expect(await postgresError(change({ status: "active" }))).toMatch(
    /Invalid OAuth client transition/,
  );
  const revoked = await change({ status: "revoked", revokedAt: new Date() });
  expect(revoked).toHaveLength(1);
  expect(await change({ status: "active", revokedAt: null })).toEqual([]);
  expect(await change({ revokedAt: new Date() })).toEqual([]);
  expect(
    await postgresError(withTenant(db.app.db, db.acme, (tx) => tx.delete(clients).where(target))),
  ).toMatch(/permission denied/);
});

it("binds approvals to a tenant and application and reserves null for static profiles", async () => {
  const [local] = await insert(db.acme, "local");
  const [other] = await insert(db.beta, "local");
  const sessionId = await sessionIn(db, db.acme);
  const bind = (registrationId: string | null, applicationId = client.applicationId) =>
    withTenant(db.app.db, db.acme, (tx) =>
      tx
        .insert(oauthGrants)
        .values({
          agencyId: db.acme,
          sessionId,
          registrationId,
          applicationId,
          providerHash: "e".repeat(64),
          consent: { version: 1, approved: { whoami: [] } },
          expiresAt: sql`now()+interval '1 hour'`,
        })
        .returning(),
    );
  expect(await postgresError(bind(other!.id))).toMatch(/oauth_grants_registration_fk/);
  expect(await postgresError(bind(local!.id, "cpsdesk-chatgpt"))).toMatch(
    /oauth_grants_registration_fk/,
  );
  expect(await postgresError(bind(null, "other"))).toMatch(/oauth_grants_static_only/);
  expect(await bind(local!.id)).toHaveLength(1);
  expect(
    await postgresError(
      withTenant(db.app.db, db.acme, (tx) => tx.update(oauthGrants).set({ registrationId: null })),
    ),
  ).toMatch(/permission denied/);
});

it.each(["claude", "chatgpt"])("pins gateway %s to CIMD and its own callback", async (app) => {
  const base = "https://mcp.cpsdesk.com/oauth/";
  const entry = {
    ...client,
    agencyId: db.beta,
    method: "cimd" as const,
    clientId: base + app + ".json",
    applicationId: "gateway-" + app,
    metadata: { refresh: true, redirectUri: base + "callback/" + app },
  };
  const store = (data: Partial<typeof clients.$inferInsert>) =>
    withTenant(db.app.db, db.beta, (tx) =>
      tx
        .insert(clients)
        .values({ ...entry, ...data })
        .returning(),
    );
  expect(await postgresError(store({ clientId: base + "wrong.json" }))).toMatch(
    /oauth_clients_identity/,
  );
  expect(await postgresError(store({ method: "dcr", clientId: "dynamic" }))).toMatch(
    /oauth_clients_identity/,
  );
  expect(
    await postgresError(
      store({
        metadata: {
          refresh: true,
          redirectUri: base + "callback/" + (app === "claude" ? "chatgpt" : "claude"),
        },
      }),
    ),
  ).toMatch(/oauth_clients_metadata/);
  expect(await store({})).toHaveLength(1);
});
