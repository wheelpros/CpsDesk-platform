import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DemoLink, DemoLinkList, MadeDemoLink } from "@cpsdesk/contracts";
import { newToken } from "../../../src/core/auth/tokens";
import { signIn } from "../support/test-app";
import { daysFromNow, startDemoSite, type DemoSite } from "./support/demo-site";

const MAIN = "acme";
const visitor = {
  visitorName: "Lina Haddad",
  company: "Haddad Studio",
  businessType: "marketing_agency",
  days: 7,
};

let site: DemoSite;

beforeAll(async () => {
  site = await startDemoSite();
}, 120_000);

afterAll(async () => {
  await site?.close();
});

const make = async (company = visitor.company): Promise<MadeDemoLink> => {
  const answer = await site.desk("POST", "", { ...visitor, company });
  expect(answer.statusCode).toBe(201);
  return answer.json();
};
const days = (link: DemoLink) => (Date.parse(link.endsAt) - Date.now()) / 86_400_000;

describe("the sales desk's demo links", () => {
  it("gives out a new link's address once, and keeps only a hash of its code", async () => {
    const { link, url } = await make();
    expect(link).toMatchObject({
      company: "Haddad Studio",
      state: "preparing",
      canExtend: false,
    });
    expect(days(link)).toBeCloseTo(14, 1);
    const [, code] = /^https:\/\/acme\.cpsdesk\.test\/try\/([\w-]{22})$/.exec(url)!;

    const listed = await site.desk("GET");
    expect(listed.json()).toMatchObject({ total: 1, active: 1, limit: 20 });
    expect(listed.body).not.toContain(code);
    expect(JSON.stringify(await site.allLinks())).not.toContain(code);
  });

  it("refuses a link without a company, or for longer than 90 days", async () => {
    for (const wrong of [{ company: " " }, { days: 91 }, { businessType: "bakery" }]) {
      const answer = await site.desk("POST", "", { ...visitor, ...wrong });
      expect(answer.statusCode).toBe(400);
    }
  });

  it("lists only the ones asked for, when some are", async () => {
    const [one, two] = [await make("One"), await make("Two")];
    await make("Three");
    const ids = [one, two, { link: { id: crypto.randomUUID() } }].map(({ link }) => link.id);
    const listed = (await site.desk("GET", `?ids=${ids.join(",")}`)).json<DemoLinkList>();
    expect(listed.items.map(({ company }) => company).sort()).toEqual(["One", "Two"]);
    expect(listed).toMatchObject({ total: 2, active: 4 });
    expect((await site.desk("GET", "?ids=not-an-id")).statusCode).toBe(400);
  });

  it("takes the desk's key and nothing else, not even the Director's session", async () => {
    const cookie = await signIn(site.app, MAIN);
    expect((await site.ask(MAIN, "GET", "/api/demo/links", { cookie })).statusCode).toBe(401);
    expect((await site.desk("GET", "", undefined, newToken())).statusCode).toBe(401);
    expect((await site.desk("POST", "", visitor, "")).statusCode).toBe(401);
  });

  it("doesn't exist on any other agency's address", async () => {
    const cookie = await signIn(site.app, "beta");
    expect((await site.ask("beta", "GET", "/api/demo/links", { cookie })).statusCode).toBe(404);
    const made = await site.ask("beta", "POST", "/api/demo/links", { cookie, payload: visitor });
    expect(made.statusCode).toBe(404);
  });

  it("takes a deleted link off the list at once", async () => {
    const { link } = await make("Soon gone");
    expect((await site.desk("DELETE", `/${link.id}`)).statusCode).toBe(204);
    expect((await site.desk("GET")).body).not.toContain("Soon gone");
    expect((await site.desk("DELETE", `/${link.id}`)).statusCode).toBe(404);
    expect((await site.desk("DELETE", "/not-an-id")).statusCode).toBe(404);
  });
});

describe("giving a demo more time", () => {
  const extend = (id: string, more = 3) => site.desk("POST", `/${id}/extend`, { days: more });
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
  const { active, limit } = (await site.desk("GET")).json();
  for (let left = limit - active - 1; left > 0; left--) await make(`Company ${left}`);
  const last = await Promise.all([1, 2].map(() => site.desk("POST", "", visitor)));
  expect(last.map((answer) => answer.statusCode).sort()).toEqual([201, 409]);
  const refused = last.find((answer) => answer.statusCode === 409)!;
  expect(refused.json()).toMatchObject({ error: { code: "demo_links_full" } });
});
