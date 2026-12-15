import { afterAll, expect, it, vi } from "vitest";
import { auditEvents, eq, oauthClients, oauthGrants, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../src/core/database/database.module";
import { DocumentTransport } from "../../../src/modules/oauth/cimd/transport";
import { OAuthRedis, oauthKey } from "../../../src/modules/oauth/provider/oauth-redis";
import { ClientsRepository } from "../../../src/modules/oauth/registrations/clients.repository";
import { mcpFixture, type Pair } from "../support/mcp/fixture";
import { authorize } from "../support/mcp/oauth/authorization";
import { hostedDocuments } from "../support/mcp/oauth/hosted-documents";
import { exchange, invoke } from "../support/mcp/requests";
import { agencyIdOf } from "../support/people";

const fixture = mcpFixture(true);
const doc = hostedDocuments.ChatGPT;
const transport = vi
  .spyOn(DocumentTransport.prototype, "retrieve")
  .mockResolvedValue({ body: doc, ttl: 300 });
afterAll(() => {
  transport.mockRestore();
});

it("blocks refresh during an outage, then suspends on approved digest drift during consent", async () => {
  const { portal, first, second, cookie, tokens } = fixture();
  const agency = await agencyIdOf(portal.app, "demo");
  const redis = portal.app.get(OAuthRedis).client;
  const clients = portal.app.get(ClientsRepository);
  const options = { clientId: doc.client_id };
  const key = oauthKey(agency, "cimd", doc.client_id);
  const fixed = await tokens();
  const { error, ...proof } = await authorize(first.fetch, cookie, "allow", options);
  expect(error).toBeNull();
  const issued = await exchange(second.fetch, { ...proof, grant_type: "authorization_code" });
  expect(issued.status).toBe(200);
  const pair = (await issued.json()) as Pair;
  const active = await clients.documentState(agency, doc.client_id);
  expect(active?.name).toBe("ChatGPT");
  await redis.del(key);
  transport.mockRejectedValueOnce(new Error("timeout"));
  const failed = await exchange(second.fetch, {
    grant_type: "refresh_token",
    refresh_token: pair.refresh_token,
    client_id: doc.client_id,
  });
  expect(failed.status).toBeGreaterThanOrEqual(400);
  expect(await clients.documentState(agency, doc.client_id)).toEqual(active);
  expect((await invoke(first.fetch, pair.access_token)).status).toBe(200);

  // The next resolution recovers. Expire only the fixture cache before POST.
  await expect(
    authorize(first.fetch, cookie, "allow", {
      ...options,
      beforeDecision: async () => {
        await redis.del(key);
        transport.mockResolvedValueOnce({
          body: { ...doc, grant_types: ["authorization_code"] },
          ttl: 300,
        });
      },
    }),
  ).rejects.toThrow(/403/);
  expect((await invoke(second.fetch, pair.access_token)).status).toBe(401);
  expect((await invoke(second.fetch, fixed.access_token)).status).toBe(200);
  await expect(authorize(second.fetch, cookie, "allow", options)).rejects.toThrow();
  await withTenant(portal.app.get<Db>(DB), agency, async (tx) => {
    const [row] = await tx
      .select()
      .from(oauthClients)
      .where(eq(oauthClients.clientId, doc.client_id));
    expect(row).toMatchObject({
      id: active!.registrationId,
      status: "suspended",
      digest: active!.digest,
    });
    const grants = await tx
      .select()
      .from(oauthGrants)
      .where(eq(oauthGrants.registrationId, row!.id));
    expect(grants).toMatchObject([{ revokedAt: expect.any(Date) }]);
    const events = await tx.select().from(auditEvents).where(eq(auditEvents.targetId, row!.id));
    expect(
      events.filter((event) => event.action === "connected_app.client_suspended"),
    ).toHaveLength(1);
  });
});
