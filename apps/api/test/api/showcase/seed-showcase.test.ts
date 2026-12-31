import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, sampleSets, seedDemoSite } from "@cpsdesk/db";
import { seedShowcase } from "../../../src/showcase/seed-showcase";
import { hostOf, startTestApp, type TestApp } from "../support/test-app";
import { ARABIC, PAGES } from "./support/pages";

/*
 * The demo site's showcase, seeded beside the test agencies under its own
 * address, then read back the way a visitor in each language would.
 */
const PASSWORD = "a-showcase-password";
const SITE = "showroom";

let testApp: TestApp;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp({ demo: true });
  const owner = createDb(testApp.database.ownerUrl, 1);
  await seedDemoSite(owner.db, { subdomain: SITE, name: "CpsDesk", password: PASSWORD });
  await owner.pool.end();
  await seedShowcase(testApp.app, {
    host: hostOf(SITE),
    password: PASSWORD,
    sample: sampleSets.marketing_agency,
  });
  director = await signIn("director@demo.test");
}, 300_000);

afterAll(async () => {
  await testApp?.close();
});

async function signIn(email: string): Promise<string> {
  const res = await testApp.app.inject({
    method: "POST",
    url: "/api/auth/sign-in",
    payload: { email, password: PASSWORD },
    headers: { host: hostOf(SITE), origin: `http://${hostOf(SITE)}` },
  });
  const cookie = res.cookies.find((c) => c.name.endsWith("session"))!;
  return `${cookie.name}=${cookie.value}`;
}

const read = async (url: string, language: string, cookie = director) => {
  const res = await testApp.app.inject({
    url,
    headers: { host: hostOf(SITE), cookie, "accept-language": language },
  });
  expect(res.statusCode, `${url}: ${res.body}`).toBe(200);
  return res.json();
};

describe("the demo site's showcase", () => {
  it("fills every page", async () => {
    expect((await read("/api/clients", "ar")).items).toHaveLength(5);
    expect((await read("/api/projects", "ar")).items).toHaveLength(8);
    expect((await read("/api/content", "ar")).items).toHaveLength(4);
    expect((await read("/api/library/files", "ar")).items).toHaveLength(4);
    expect((await read("/api/inquiries/leads", "ar")).items).toHaveLength(3);
    expect((await read("/api/forms", "ar")).items).toHaveLength(2);
    const reports = (await read("/api/activity-reports/team", "ar")).items as { stage: string }[];
    expect(reports.map((report) => report.stage).sort()).toEqual([
      "changes",
      "progress",
      "reviewed",
      "todo",
    ]);
    const mine = (await read("/api/activity-reports/mine", "ar")).items as { stage: string }[];
    expect(mine.map((report) => report.stage)).toEqual(["review"]);
    expect((await read("/api/activity-reports/templates", "ar")).items).toHaveLength(1);
  });

  it("shows a contract at each point of its life, in the reader's language", async () => {
    const { items, counts } = await read("/api/contracts", "fr");
    expect(counts).toEqual({ waiting: 1, signed: 2, ending: 1, draft: 1 });
    expect(items).toHaveLength(5);
    const waiting = items.find((item: { status: string }) => item.status === "waiting");
    expect(waiting).toMatchObject({ signedBy: ["agency"], price: "48 000 riyals saoudiens" });
    for (const [language, title] of [
      ["fr", "Application de commande et de livraison"],
      ["ar", "تطبيق الطلب والتوصيل"],
    ] as const) {
      expect(await read(`/api/contracts/${waiting.id}`, language)).toMatchObject({
        title,
        language,
      });
    }
    const client = await signIn("client@demo.test");
    expect((await read("/api/me/contracts", "en", client)).items).toMatchObject([
      { status: "waiting", toSign: true },
    ]);
  });

  it("shows no Arabic to an English, French, German, Spanish or Italian reader", async () => {
    for (const language of ["en", "fr", "de", "es", "it"]) {
      for (const page of PAGES) {
        const body = JSON.stringify(await read(page, language));
        expect(body.match(ARABIC), `${page} in ${language}`).toBeNull();
      }
    }
  });

  it("gives people a name of each language", async () => {
    const names = async (language: string) =>
      JSON.stringify(await read("/api/settings/staff", language));
    expect(await names("en")).toContain("James Carter");
    expect(await names("fr")).toContain("Julien Moreau");
    expect(await names("de")).toContain("Jonas Becker");
    expect(await names("ar")).toContain("خالد العتيبي");
  });

  it("offers the same staff for a post as in the role switch, one in each role", async () => {
    type Person = { kind?: string; role: string | null };
    const accounts = (await read("/api/demo/accounts", "en")) as Person[];
    const staff = accounts.filter((account) => account.kind === "staff");
    const { people } = (await read("/api/content/team-options", "en")) as { people: Person[] };
    const roles = (list: Person[]) => list.map((person) => person.role).sort();
    expect(roles(people)).toEqual(roles(staff));
  });

  it("reads in each language on the client's side too", async () => {
    const owner = await signIn("lumen@demo.test");
    const files = JSON.stringify(await read("/api/library/shared", "de", owner));
    expect(files).toContain("logo-uebersicht.png");
    const forms = JSON.stringify(await read("/api/me/forms", "fr", owner));
    expect(forms).toContain("Questionnaire de brief du site");
  });

  it("gives every client person a photo", async () => {
    const clients = (await read("/api/clients", "en")).items as { id: string }[];
    for (const client of clients) {
      const { people } = await read(`/api/clients/${client.id}`, "en");
      expect(people.every((person: { photoUrl: string | null }) => person.photoUrl)).toBe(true);
    }
  });
});
