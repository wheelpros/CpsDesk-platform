import { MAX_LOGIN_SLIDES } from "@cpsdesk/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { caller, signInAs } from "../support/people";
import { hostOf, signIn, startTestApp, type TestApp } from "../support/test-app";
import { uploadAs } from "./settings-calls";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const publicProfile = async () =>
  (await testApp.app.inject({ url: "/api/agency", headers: { host: hostOf("acme") } })).json();

const details = {
  name: "Acme Studio",
  nameAr: "استوديو أكمي",
  legalName: "Acme Studio Ltd",
  websiteUrl: "acme.example",
  supportEmail: "Help@Acme.Example",
  supportWhatsapp: "+44 7700 900123",
  defaultLocale: "ar",
};

describe("Settings > General", () => {
  it("saves the company details, tidied, and the public pages show them", async () => {
    const saved = await call(director, "PUT", "/api/settings/company", details);
    expect(saved.json()).toEqual({
      ...details,
      websiteUrl: "https://acme.example",
      supportEmail: "help@acme.example",
    });
    expect(await publicProfile()).toMatchObject({
      name: "Acme Studio",
      nameAr: "استوديو أكمي",
      defaultLocale: "ar",
      legalName: "Acme Studio Ltd",
      websiteUrl: "https://acme.example",
      support: { email: "help@acme.example", whatsapp: "+44 7700 900123" },
    });
  });

  it("clears an optional detail sent empty", async () => {
    const res = await call(director, "PUT", "/api/settings/company", {
      ...details,
      legalName: "",
      supportWhatsapp: "",
    });
    expect(res.json()).toMatchObject({ legalName: null, supportWhatsapp: null });
  });

  it("refuses a nameless company and a WhatsApp number without a country code", async () => {
    for (const bad of [
      { name: " " },
      { supportWhatsapp: "07700 900123" },
      { supportEmail: "x@" },
    ]) {
      const res = await call(director, "PUT", "/api/settings/company", { ...details, ...bad });
      expect(res.statusCode, JSON.stringify(bad)).toBe(400);
    }
  });
});

describe("Settings > Branding", () => {
  it("sets and clears the brand colour", async () => {
    const set = await call(director, "PUT", "/api/settings/branding/color", { color: "#0B6E4F" });
    expect(set.json().color).toBe("#0b6e4f");
    expect((await publicProfile()).brand.color).toBe("#0b6e4f");
    const cleared = await call(director, "PUT", "/api/settings/branding/color", { color: null });
    expect(cleared.json().color).toBeNull();
  });

  it("replaces a logo with a re-encoded picture under a new URL, and removes it", async () => {
    const before = (await call(director, "GET", "/api/settings/branding")).json();
    const res = await uploadAs(
      testApp,
      director,
      "PUT",
      "/api/settings/branding/logo/dark",
      "logo",
    );
    expect(res.statusCode).toBe(200);
    const after = res.json();
    expect(after.logoDarkUrl).not.toBe(before.logoDarkUrl);
    const logo = await testApp.app.inject({
      url: after.logoDarkUrl,
      headers: { host: hostOf("acme") },
    });
    expect(logo.headers["content-type"]).toBe("image/webp");

    const removed = await call(director, "DELETE", "/api/settings/branding/logo/dark");
    expect(removed.json().logoDarkUrl).toBeNull();
  });

  it("knows only light and dark logos", async () => {
    const res = await call(director, "DELETE", "/api/settings/branding/logo/purple");
    expect(res.statusCode).toBe(404);
  });
});

describe("Settings > Sign-in page", () => {
  const add = (title: string, subtitle = "") =>
    uploadAs(testApp, director, "POST", "/api/settings/slides", "image", { title, subtitle });
  const visible = async () =>
    (
      await testApp.app.inject({ url: "/api/agency/slides", headers: { host: hostOf("acme") } })
    ).json().items;

  it("adds, hides, reorders and removes slides, and the sign-in page shows the visible ones", async () => {
    const first = (await add("Projects in one place", "Every phase, every file")).json();
    const second = (await add("Talk to your team")).json();
    expect(second).toMatchObject({ title: "Talk to your team", subtitle: null, hidden: false });

    await call(director, "PUT", `/api/settings/slides/${first.id}`, {
      title: first.title,
      subtitle: first.subtitle,
      hidden: true,
    });
    expect((await visible()).map((slide: { id: string }) => slide.id)).toEqual([second.id]);

    const order = await call(director, "PUT", "/api/settings/slides/order", {
      ids: [second.id, first.id],
    });
    expect(order.json().items.map((slide: { id: string }) => slide.id)).toEqual([
      second.id,
      first.id,
    ]);

    const image = await testApp.app.inject({
      url: second.imageUrl,
      headers: { host: hostOf("acme") },
    });
    expect(image.headers["content-type"]).toBe("image/webp");
    const hiddenImage = await testApp.app.inject({
      url: first.imageUrl,
      headers: { host: hostOf("acme") },
    });
    expect(hiddenImage.statusCode).toBe(404);

    expect((await call(director, "DELETE", `/api/settings/slides/${first.id}`)).statusCode).toBe(
      204,
    );
    expect((await call(director, "GET", "/api/settings/slides")).json().items).toHaveLength(1);
  });

  it("needs a title, and an order that names every slide once", async () => {
    expect((await add("")).statusCode).toBe(400);
    const res = await call(director, "PUT", "/api/settings/slides/order", {
      ids: [crypto.randomUUID()],
    });
    expect(res.statusCode).toBe(400);
  });

  it("stops at the slideshow's limit", async () => {
    const { items } = (await call(director, "GET", "/api/settings/slides")).json();
    for (let n = items.length; n < MAX_LOGIN_SLIDES; n++) await add(`Slide ${n}`);
    expect((await add("One too many")).json().error.code).toBe("slides_full");
  });
});

describe("who may change the company's settings", () => {
  it("is the Director, not the other roles or clients", async () => {
    const others = [
      await signInAs(testApp.app, "account_manager"),
      await signInAs(testApp.app, "admin"),
      await signIn(testApp.app, "acme", undefined, "client@acme.test"),
    ];
    for (const cookie of others) {
      for (const url of [
        "/api/settings/company",
        "/api/settings/branding",
        "/api/settings/slides",
      ]) {
        expect((await call(cookie, "GET", url)).statusCode, url).toBe(403);
      }
    }
  });
});
