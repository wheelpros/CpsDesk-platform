import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoEmail } from "@cpsdesk/db";
import type { DemoLink, MadeDemoLink } from "@cpsdesk/contracts";
import { signIn } from "../support/test-app";
import { daysFromNow, startDemoSite, type DemoSite } from "./support/demo-site";

const MAIN = "acme";
const visitor = {
  visitorName: "Lina Haddad",
  company: "Haddad Studio",
  email: "Lina@Haddad.example",
  businessType: "marketing_agency",
  days: 7,
};

let site: DemoSite;
let director: string;

beforeAll(async () => {
  site = await startDemoSite();
  director = await signIn(site.app, MAIN);
}, 120_000);

afterAll(async () => {
  await site?.close();
});

const ask = (method: "GET" | "POST" | "DELETE", url: string, payload?: object) =>
  site.ask(MAIN, method, url, { cookie: director, payload });
const make = async (company = visitor.company): Promise<MadeDemoLink> => {
  const answer = await ask("POST", "/api/demo/links", { ...visitor, company });
  expect(answer.statusCode).toBe(201);
  return answer.json();
};
const days = (link: DemoLink) => (Date.parse(link.endsAt) - Date.now()) / 86_400_000;

describe("the Director's demo links", () => {
  it("gives out a new link's address once, and keeps only a hash of its code", async () => {
    const { link, url } = await make();
    expect(link).toMatchObject({
      company: "Haddad Studio",
      email: "lina@haddad.example",
      state: "preparing",
      canExtend: false,
    });
    expect(days(link)).toBeCloseTo(14, 1);
    const [, code] = /^https:\/\/acme\.cpsdesk\.test\/try\/([\w-]{22})$/.exec(url)!;

    const listed = await ask("GET", "/api/demo/links");
    expect(listed.json()).toMatchObject({ total: 1, active: 1, limit: 20, usualDays: 7 });
    expect(listed.body).not.toContain(code);
    expect(JSON.stringify(await site.allLinks())).not.toContain(code);
  });

  it("refuses a link without a company, or for longer than 90 days", async () => {
    for (const wrong of [{ company: " " }, { days: 91 }, { businessType: "bakery" }]) {
      const answer = await ask("POST", "/api/demo/links", { ...visitor, ...wrong });
      expect(answer.statusCode).toBe(400);
    }
  });

  it("is only for the Director", async () => {
    const admin = await signIn(site.app, MAIN, undefined, demoEmail("super_admin", MAIN));
    const answer = await site.ask(MAIN, "GET", "/api/demo/links", { cookie: admin });
    expect(answer.statusCode).toBe(403);
    expect((await site.ask(MAIN, "GET", "/api/demo/links")).statusCode).toBe(401);
  });

  it("doesn't exist on any other agency's address", async () => {
    const other = await signIn(site.app, "beta");
    for (const [method, url] of [
      ["GET", "/api/demo/links"],
      ["POST", "/api/demo/links"],
      ["DELETE", `/api/demo/links/${crypto.randomUUID()}`],
    ] as const) {
      const answer = await site.ask("beta", method, url, { cookie: other, payload: visitor });
      expect(answer.statusCode, url).toBe(404);
    }
  });

  it("takes a deleted link off the list at once", async () => {
    const { link } = await make("Soon gone");
    expect((await ask("DELETE", `/api/demo/links/${link.id}`)).statusCode).toBe(204);
    expect((await ask("GET", "/api/demo/links")).body).not.toContain("Soon gone");
    expect((await ask("DELETE", `/api/demo/links/${link.id}`)).statusCode).toBe(404);
    expect((await ask("DELETE", "/api/demo/links/not-an-id")).statusCode).toBe(404);
  });
});

describe("giving a demo more time", () => {
  const extend = (id: string, more = 3) =>
    ask("POST", `/api/demo/links/${id}/extend`, { days: more });
  const COPY = "demo-extend00";
  /** The demo agency beta plays the copy: only its id matters here. */
  const linkInState = async (values: Parameters<DemoSite["changeLink"]>[1]) => {
    await site.changeLink(COPY, { stoppedAt: null, readyAt: new Date(), ...values });
    return (await site.linkOf(COPY))!.id;
  };

  beforeAll(async () => {
    await site.addLink(COPY, { copyAgencyId: await site.idOf("beta") });
  });

  it("adds the days to the end of one still open", async () => {
    const answer = await extend(await linkInState({ endsAt: daysFromNow(2) }));
    expect(days(answer.json())).toBeCloseTo(5, 1);
  });

  it("starts from today for one that ended or was stopped", async () => {
    const ended = await extend(await linkInState({ endsAt: daysFromNow(-4) }));
    expect(days(ended.json())).toBeCloseTo(3, 1);
    const stopped = await extend(
      await linkInState({ endsAt: daysFromNow(5), stoppedAt: new Date() }),
    );
    expect(days(stopped.json())).toBeCloseTo(3, 1);
    expect(stopped.json()).toMatchObject({ state: "not_opened" });
  });

  it("can't bring back one whose copy has been deleted", async () => {
    const answer = await extend(await linkInState({ endsAt: daysFromNow(-9), copyAgencyId: null }));
    expect(answer.statusCode).toBe(409);
    expect(answer.json()).toMatchObject({ error: { code: "demo_gone" } });
  });
});

it("stops at the most demos that can be open at once, even for two made together", async () => {
  const { active, limit } = (await ask("GET", "/api/demo/links")).json();
  for (let left = limit - active - 1; left > 0; left--) await make(`Company ${left}`);
  const last = await Promise.all([1, 2].map(() => ask("POST", "/api/demo/links", visitor)));
  expect(last.map((answer) => answer.statusCode).sort()).toEqual([201, 409]);
  const refused = last.find((answer) => answer.statusCode === 409)!;
  expect(refused.json()).toMatchObject({ error: { code: "demo_links_full" } });
});
