import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let owner: string;
let teammate: string;

beforeAll(async () => {
  testApp = await startTestApp();
  call = caller(testApp.app);
  owner = await signInAs(testApp.app, "client");
  teammate = await signIn(testApp.app, "acme", undefined, "teammate@acme.test");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const mine = async (cookie: string) => (await call(cookie, "GET", "/api/me/profile")).json();

describe("a client's own profile", () => {
  it("shows their details and their company", async () => {
    expect(await mine(owner)).toMatchObject({
      name: "Northwind Owner",
      email: "client@acme.test",
      whatsapp: "+44 7700 900000",
      company: { name: "Northwind Trading", isOwner: true },
    });
    expect((await mine(teammate)).company).toMatchObject({ isOwner: false });
  });

  it("lets the owner change their details and the company's website and description", async () => {
    const res = await call(owner, "PATCH", "/api/me/profile", {
      name: "Nadia Owner",
      phone: "",
      whatsapp: "+44 7700 900123",
      company: { website: "northwind.example/about", description: "Paper and pens." },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      name: "Nadia Owner",
      email: "client@acme.test",
      phone: null,
      company: {
        name: "Northwind Trading",
        website: "https://northwind.example/about",
        description: "Paper and pens.",
      },
    });
  });

  it("lets a teammate change only their own details", async () => {
    const own = await call(teammate, "PATCH", "/api/me/profile", {
      name: "Nora T.",
      phone: "+44 20 1234 5678",
      whatsapp: "",
    });
    expect(own.statusCode).toBe(200);
    const company = await call(teammate, "PATCH", "/api/me/profile", {
      name: "Nora T.",
      phone: "",
      whatsapp: "",
      company: { website: "", description: "Taken over" },
    });
    expect(company.statusCode).toBe(403);
  });

  it("needs a name, and a WhatsApp number with its country code", async () => {
    const blank = { name: " ", phone: "", whatsapp: "" };
    expect((await call(owner, "PATCH", "/api/me/profile", blank)).statusCode).toBe(400);
    const local = { name: "Nadia", phone: "", whatsapp: "07700 900123" };
    expect((await call(owner, "PATCH", "/api/me/profile", local)).statusCode).toBe(400);
  });

  it("has no company for staff", async () => {
    const director = await signIn(testApp.app, "acme");
    expect((await mine(director)).company).toBeNull();
    const updated = await call(director, "PATCH", "/api/me/profile", {
      name: "Updated Director",
      phone: "",
      whatsapp: "",
    });
    expect(updated.statusCode).toBe(200);
    expect((await mine(director)).name).toBe("Updated Director");
    const manager = await signInAs(testApp.app, "account_manager");
    const res = await call(manager, "PATCH", "/api/me/profile", {
      name: "Sara",
      phone: "",
      whatsapp: "",
      company: { website: "", description: "" },
    });
    expect(res.statusCode).toBe(403);
  });
});
