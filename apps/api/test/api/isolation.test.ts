/*
 * Agency isolation through the real HTTP stack on a real PostgreSQL. Every
 * new agency-owned endpoint gets a case here: another agency's ids must be
 * invisible, and a body can never choose the agency.
 */
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, seedDemo } from "@cpsdesk/db";
import { startTestDatabase, type TestDatabase } from "@cpsdesk/db/testing";
import { createApp } from "../../src/app";

const BASE_DOMAIN = "cpsdesk.test";
const host = (subdomain: string) => `${subdomain}.${BASE_DOMAIN}`;

let database: TestDatabase;
let app: NestFastifyApplication;

beforeAll(async () => {
  database = await startTestDatabase();
  const owner = createDb(database.ownerUrl, 1);
  await seedDemo(owner.db);
  await owner.pool.end();
  app = await createApp({
    DATABASE_URL: database.appUrl,
    BASE_DOMAIN,
    API_PORT: 0,
    TRUST_PROXY: false,
  });
}, 120_000);

afterAll(async () => {
  await app?.close();
  await database?.stop();
});

function call(method: "GET" | "POST", url: string, hostName: string, payload?: object) {
  return app.inject({ method, url, headers: { host: hostName }, payload });
}

async function clientsOf(subdomain: string): Promise<{ id: string; name: string }[]> {
  return (await call("GET", "/api/clients", host(subdomain))).json().items;
}

describe("host to agency", () => {
  it("answers the health check on any host", async () => {
    const res = await call("GET", "/api/health", "localhost");
    expect(res.json()).toEqual({ status: "ok", database: "up" });
  });

  it("brands the shell with the host's agency", async () => {
    const res = await call("GET", "/api/agency", host("beta"));
    expect(res.json()).toMatchObject({ subdomain: "beta", defaultLocale: "ar" });
  });

  it.each(["nobody.cpsdesk.test", "cpsdesk.test", "acme.other.test", "localhost"])(
    "gives %s the same 404 as an unknown page",
    async (hostName) => {
      const res = await call("GET", "/api/clients", hostName);
      expect(res.statusCode).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    },
  );

  it("ignores X-Forwarded-Host unless the proxy is trusted", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/agency",
      headers: { host: host("acme"), "x-forwarded-host": host("beta") },
    });
    expect(res.json().subdomain).toBe("acme");
  });
});

describe("client accounts across agencies", () => {
  it("lists only the host's agency", async () => {
    const acme = await clientsOf("acme");
    const beta = await clientsOf("beta");
    expect(acme.map((c) => c.name)).toEqual(["Blue Dune Cafe", "Northwind Trading"]);
    expect(beta.map((c) => c.name)).not.toContain("Northwind Trading");
  });

  it("returns 404 for another agency's id", async () => {
    const [betaClient] = await clientsOf("beta");
    const res = await call("GET", `/api/clients/${betaClient!.id}`, host("acme"));
    expect(res.statusCode).toBe(404);
  });

  it("returns 404, not a server error, for a malformed id", async () => {
    const res = await call("GET", "/api/clients/not-a-uuid", host("acme"));
    expect(res.statusCode).toBe(404);
  });

  it("creates in the host's agency even when the body names another", async () => {
    const [betaClient] = await clientsOf("beta");
    const res = await call("POST", "/api/clients", host("acme"), {
      name: "Desert Rose",
      agencyId: betaClient!.id,
    });
    expect(res.statusCode).toBe(201);
    expect((await clientsOf("acme")).map((c) => c.name)).toContain("Desert Rose");
    expect((await clientsOf("beta")).map((c) => c.name)).not.toContain("Desert Rose");
  });

  it("validates the body with the shared contract", async () => {
    const res = await call("POST", "/api/clients", host("acme"), { name: "   " });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("bad_request");
  });
});
