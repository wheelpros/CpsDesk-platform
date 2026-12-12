import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { openEventStream } from "../support/event-stream";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

/*
 * Beta Studio's sample data is stored in Arabic. On a demo site each reply
 * shows it in the visitor's language, so no page mixes the two.
 */
let testApp: TestApp;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp({ demo: true });
  director = await signIn(testApp.app, "beta");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const get = (url: string, language?: string) =>
  testApp.app.inject({
    method: "GET",
    url,
    headers: {
      host: hostOf("beta"),
      origin: originOf("beta"),
      cookie: director,
      ...(language && { "accept-language": language }),
    },
  });

const projectTitles = async (language: string) =>
  (await get("/api/projects", language)).json().items.map((p: { title: string }) => p.title);

describe("demo sample data in the visitor's language", () => {
  it("shows the stored Arabic in English to an English reader", async () => {
    expect(await projectTitles("en-GB,en;q=0.9")).toEqual(["New website launch"]);
    const res = await get("/api/projects", "en");
    expect(res.json().items[0].client.name).toBe("Oasis Restaurants");
    expect(res.headers.vary).toContain("Accept-Language");
  });

  it("shows a project's phases, notes and rich text in English too", async () => {
    const [project] = (await get("/api/projects", "en")).json().items;
    const phases = `/api/projects/${project.id}/phases`;
    const [first] = (await get(phases, "en")).json().items;
    expect(first.title).toBe("Planning workshop");
    const phase = JSON.stringify((await get(`${phases}/${first.id}`, "en")).json());
    expect(phase).toContain("<p>Goals, audience and the core pages.</p>");
    expect(phase).toContain("Runs the workshop");
    expect(phase).not.toMatch(/[\u0600-\u06FF]/);
  });

  it("shows it in French, German, Spanish and Italian too", async () => {
    expect(await projectTitles("fr-FR")).toEqual(["Lancement du nouveau site"]);
    expect(await projectTitles("de")).toEqual(["Start der neuen Website"]);
    expect(await projectTitles("es")).toEqual(["Lanzamiento del nuevo sitio web"]);
    expect(await projectTitles("it")).toEqual(["Lancio del nuovo sito"]);
  });

  it("keeps it in Arabic for an Arabic reader", async () => {
    expect(await projectTitles("ar")).toEqual(["إطلاق الموقع الجديد"]);
  });

  it("shows the role switcher's people in the reader's language", async () => {
    const names = async (language: string) =>
      (await get("/api/demo/accounts", language)).json().map((a: { name: string }) => a.name);
    expect(await names("en")).toContain("Beta Director");
    expect(await names("en")).not.toContain("مدير بيتا");
    expect(await names("ar")).toContain("صاحب فالكون");
    expect(await names("ar")).not.toContain("Falcon Owner");
  });

  it("names the signed-in person in the reader's language", async () => {
    expect((await get("/api/auth/me", "en")).json().name).toBe("Beta Director");
  });

  it("leaves the reply as stored when no language is asked for", async () => {
    expect((await get("/api/auth/me")).json().name).toBe("مدير بيتا");
  });

  it("keeps the live stream's refusals", async () => {
    const teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    await testApp.app.listen(0, "127.0.0.1");
    const refused = await openEventStream(await testApp.app.getUrl(), "/api/live/stream", teammate);
    refused.close();
    expect(refused.status).toBe(403);
  });
});
