import { afterAll, beforeAll, describe, expect, it } from "vitest";
import sharp from "sharp";
import { uploadLogo } from "../support/company-logo";
import { caller, signInAs } from "../support/people";
import { hostOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let owner: string;
let teammate: string;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  owner = await signInAs(testApp.app, "client");
  teammate = await signIn(testApp.app, "acme", undefined, "teammate@acme.test");
  director = await signIn(testApp.app, "acme");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const COMPANY = { name: "Northwind Trading", website: "", description: "" };
const get = (cookie: string, url: string) =>
  testApp.app.inject({ method: "GET", url, headers: { host: hostOf("acme"), cookie } });

describe("a client's company", () => {
  it("is renamed and described by its owner, and staff see it at once", async () => {
    const res = await call(owner, "PATCH", "/api/me/company", {
      name: "  Northwind Supplies ",
      website: "northwind.example/about",
      legalName: "Northwind Supplies Ltd",
      phone: "+44 20 7946 2222",
      whatsapp: "+44 7700 900222",
      description: "Paper and pens.",
    });
    expect(res.statusCode).toBe(200);
    const saved = {
      name: "Northwind Supplies",
      website: "https://northwind.example/about",
      legalName: "Northwind Supplies Ltd",
      phone: "+44 20 7946 2222",
      whatsapp: "+44 7700 900222",
      description: "Paper and pens.",
    };
    expect(res.json()).toMatchObject(saved);
    expect((await call(owner, "GET", "/api/me/company")).json()).toMatchObject(saved);
    const listed = (await call(director, "GET", "/api/clients?search=Northwind%20Supplies")).json();
    expect(listed.items).toHaveLength(1);
    const url = `/api/clients/${listed.items[0].id}`;
    expect((await call(director, "GET", url)).json()).toMatchObject(saved);
    const older = await call(owner, "PATCH", "/api/me/company", COMPANY);
    expect(older.json()).toMatchObject({
      legalName: saved.legalName,
      phone: saved.phone,
      whatsapp: saved.whatsapp,
    });
    const cleared = await call(owner, "PATCH", "/api/me/company", {
      ...COMPANY,
      phone: "",
      whatsapp: "",
    });
    expect(cleared.json()).toMatchObject({ phone: null, whatsapp: null });
  });

  it("needs a name of 150 letters at most, and a real website", async () => {
    for (const wrong of [
      { name: "  " },
      { name: "x".repeat(151) },
      { website: "not a site" },
      { phone: "bad" },
      { whatsapp: "0123456" },
    ]) {
      const res = await call(owner, "PATCH", "/api/me/company", { ...COMPANY, ...wrong });
      expect(res.statusCode, JSON.stringify(wrong).slice(0, 30)).toBe(400);
    }
  });

  it("is closed to a teammate and to staff", async () => {
    for (const cookie of [teammate, director]) {
      expect((await call(cookie, "GET", "/api/me/company")).statusCode).toBe(403);
      expect((await call(cookie, "PATCH", "/api/me/company", COMPANY)).statusCode).toBe(403);
      expect((await uploadLogo(testApp.app, cookie)).statusCode).toBe(403);
      expect((await call(cookie, "DELETE", "/api/me/company/logo")).statusCode).toBe(403);
    }
  });
});

describe("a company's logo", () => {
  it("is re-encoded whole and served from a URL that carries its hash", async () => {
    const res = await uploadLogo(testApp.app, owner);
    expect(res.statusCode).toBe(200);
    const { logoUrl } = res.json();
    expect(logoUrl).toMatch(/^\/api\/companies\/[0-9a-f-]{36}\/logo\?v=[0-9a-f]{16}$/);
    const served = await get(owner, logoUrl);
    expect(served.headers["content-type"]).toBe("image/webp");
    expect(served.headers["cache-control"]).toContain("immutable");
    const { width, height } = await sharp(served.rawPayload).metadata();
    expect([width, height]).toEqual([512, 256]);
  });

  it("is seen by the company's people and by staff, not by another client", async () => {
    const { logoUrl } = (await uploadLogo(testApp.app, owner)).json();
    expect((await get(teammate, logoUrl)).statusCode).toBe(200);
    expect((await get(director, logoUrl)).statusCode).toBe(200);
    const clientId = logoUrl.split("/")[3];
    const client = (await call(director, "GET", `/api/clients/${clientId}`)).json();
    expect(client.logoUrl).toBe(logoUrl);
    const otherClient = await signIn(testApp.app, "acme", undefined, "blue-dune@acme.test");
    expect((await get(otherClient, logoUrl)).statusCode).toBe(404);
  });

  it("refuses something that isn't a picture, and a file over 5 MB", async () => {
    const text = await uploadLogo(testApp.app, owner, Buffer.from("<svg onload=alert(1)>"));
    expect(text.statusCode).toBe(415);
    const huge = await uploadLogo(testApp.app, owner, Buffer.alloc(5 * 1024 * 1024 + 10, 1));
    expect(huge.statusCode).toBe(413);
  });

  it("can be removed", async () => {
    const { logoUrl } = (await uploadLogo(testApp.app, owner)).json();
    const res = await call(owner, "DELETE", "/api/me/company/logo");
    expect(res.json().logoUrl).toBeNull();
    expect((await get(owner, logoUrl)).statusCode).toBe(404);
  });
});
