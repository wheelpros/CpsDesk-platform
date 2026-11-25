import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { agencyLogos, createDb, eq, sql, withTenant, type Db } from "@cpsdesk/db";
import { hostOf, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let owner: { db: Db; pool: { end: () => Promise<void> } };

beforeAll(async () => {
  testApp = await startTestApp();
  owner = createDb(testApp.database.ownerUrl, 1);
}, 120_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const get = (url: string, subdomain = "acme") =>
  testApp.app.inject({ method: "GET", url, headers: { host: hostOf(subdomain) } });

describe("the agency logo", () => {
  it("is cached for good under a URL that changes with its content", async () => {
    const { brand } = (await get("/api/agency")).json();
    const res = await get(brand.logoUrl);
    expect(res.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
    expect(res.headers.etag).toMatch(/^"[0-9a-f]{64}"$/);
    expect(brand.logoUrl).toContain(res.headers.etag!.slice(1, 17));
  });

  it("can't run anything if opened on its own", async () => {
    const res = await get("/api/agency/logo");
    expect(res.headers["content-security-policy"]).toContain("sandbox");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("has a dark version, and falls back to the light one when there isn't", async () => {
    const { brand } = (await get("/api/agency")).json();
    const dark = await get(brand.logoDarkUrl);
    const light = await get(brand.logoUrl);
    expect(dark.headers.etag).not.toBe(light.headers.etag);

    const agencyId = (await get("/api/agency")).json().id;
    await withTenant(owner.db, agencyId, (tx) =>
      tx.delete(agencyLogos).where(eq(agencyLogos.variant, "dark")),
    );
    expect((await get("/api/agency")).json().brand.logoDarkUrl).toBeNull();
    expect((await get("/api/agency/logo?variant=dark")).headers.etag).toBe(light.headers.etag);
  });
});

describe("the brand colour", () => {
  it("is refused by the database unless it is #rrggbb", async () => {
    const attempt = owner.db.execute(
      sql`update agencies set brand_color = 'red;}' where subdomain = 'beta'`,
    );
    await expect(attempt).rejects.toThrow();
  });
});
