import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DemoAccount, MadeDemoLink } from "@cpsdesk/contracts";
import { hostOf, originOf } from "../support/test-app";
import { daysFromNow, sessionIn, startDemoSite, type DemoSite } from "./support/demo-site";

const MAIN = "acme";
let site: DemoSite;
let first: Visit;
let second: Visit;

interface Visit {
  id: string;
  code: string;
  copy: string;
}

async function makeVisit(company: string): Promise<Visit> {
  const made = await site.desk("POST", "", {
    visitorName: "Lina Haddad",
    company,
    businessType: "marketing_agency",
    days: 7,
  });
  const { link, url } = made.json<MadeDemoLink>();
  const row = (await site.allLinks()).find((each) => each.id === link.id)!;
  return { id: link.id, code: url.split("/try/")[1]!, copy: row.copySubdomain };
}

const look = (code: string, subdomain = MAIN) =>
  site.ask(subdomain, "POST", "/api/demo/entry/look", { payload: { code } });
const open = (code: string, subdomain = MAIN) =>
  site.ask(subdomain, "POST", "/api/demo/entry/open", { payload: { code } });
const enter = (subdomain: string, pass: string) =>
  site.ask(subdomain, "POST", "/api/demo/entry/enter", { payload: { pass } });
const manage = (id: string, action: string, payload = {}) =>
  site.desk("POST", `/${id}/${action}`, payload);
const me = (subdomain: string, cookie: string) =>
  site.ask(subdomain, "GET", "/api/auth/me", { cookie });

async function passFor(visit: Visit): Promise<string> {
  const { url } = (await open(visit.code)).json<{ url: string }>();
  const [address, pass] = url.split("#");
  expect(address).toBe(`https://${visit.copy}.cpsdesk.test/demo`);
  return pass!;
}

const goIn = async (visit: Visit) => sessionIn(await enter(visit.copy, await passFor(visit)));

beforeAll(async () => {
  site = await startDemoSite();
  first = await makeVisit("Haddad Studio");
  expect((await look(first.code)).json()).toMatchObject({ state: "preparing" });
  expect((await open(first.code)).json()).toMatchObject({ error: { code: "demo_preparing" } });
  second = await makeVisit("Second Visitor");
  await site.keeper.work();
  await site.keeper.work();
}, 240_000);

afterAll(async () => {
  await site?.close();
});

describe("a visitor's link", () => {
  it("starts nothing when it is only looked at", async () => {
    expect((await look(first.code)).json()).toMatchObject({
      state: "ready",
      visitorName: "Lina Haddad",
      company: "Haddad Studio",
      days: 7,
      endsAt: null,
    });
    expect(await site.linkOf(first.copy)).toMatchObject({ openedAt: null });
  });

  it("can be looked at as often as the page asks, from one address", async () => {
    const answers = await Promise.all(
      Array.from({ length: 100 }, () =>
        site.app.inject({
          method: "POST",
          url: "/api/demo/entry/look",
          payload: { code: first.code },
          remoteAddress: "10.3.0.1",
          headers: { host: hostOf(MAIN), origin: originOf(MAIN) },
        }),
      ),
    );
    expect(answers.every((answer) => answer.statusCode === 200)).toBe(true);
  });

  it("starts the days on its first opening alone, and lets the visitor in as the Director", async () => {
    const pass = await passFor(first);
    const opened = (await site.linkOf(first.copy))!;
    expect((opened.endsAt.getTime() - Date.now()) / 86_400_000).toBeCloseTo(7, 1);

    const entered = await enter(first.copy, pass);
    expect(entered.json()).toMatchObject({ kind: "staff", role: "director" });
    expect((await me(first.copy, sessionIn(entered))).statusCode).toBe(200);

    await goIn(first);
    expect((await site.linkOf(first.copy))!.endsAt).toEqual(opened.endsAt);
  });

  it("lets two colleagues in at the same moment", async () => {
    const passes = await Promise.all([passFor(first), passFor(first)]);
    const entered = await Promise.all(passes.map((pass) => enter(first.copy, pass)));
    expect(entered.map((answer) => answer.statusCode)).toEqual([200, 200]);
  });

  it("shows the visitor's company as the agency's name", async () => {
    const agency = await site.ask(first.copy, "GET", "/api/agency");
    expect(agency.json()).toMatchObject({ name: "Haddad Studio", demo: true });
  });

  it("makes the visitor the Director, the only one the role switch names", async () => {
    const session = await goIn(first);
    expect((await me(first.copy, session)).json()).toMatchObject({
      name: "Lina Haddad",
      role: "director",
    });
    const accounts = await site.ask(first.copy, "GET", "/api/demo/accounts", { cookie: session });
    const named = accounts
      .json<DemoAccount[]>()
      .map(({ kind, role, name }) => [role ?? kind, name]);
    expect(named).toEqual([
      ["director", "Lina Haddad"],
      ["super_admin", null],
      ["admin", null],
      ["account_manager", null],
      ["client", null],
    ]);
  });
});

describe("what doesn't open a demo", () => {
  it("is an invented code, answered like a page that isn't there", async () => {
    for (const code of ["x", "A".repeat(22), crypto.randomUUID()]) {
      expect((await look(code)).statusCode).toBe(404);
      expect((await open(code)).statusCode).toBe(404);
    }
  });

  it("is a link opened on another address than the main demo's", async () => {
    for (const subdomain of ["beta", first.copy])
      expect((await open(first.code, subdomain)).statusCode).toBe(404);
  });

  it("is a pass used before", async () => {
    const pass = await passFor(first);
    expect((await enter(first.copy, pass)).statusCode).toBe(200);
    const again = await enter(first.copy, pass);
    expect(again.statusCode).toBe(410);
    expect(again.json()).toMatchObject({ error: { code: "demo_pass_used" } });
  });

  it("is a pass older than a minute", async () => {
    const pass = await passFor(first);
    await site.agePasses(first.copy);
    expect((await enter(first.copy, pass)).statusCode).toBe(410);
  });

  it("is another copy's pass or session", async () => {
    const pass = await passFor(first);
    expect((await enter(second.copy, pass)).statusCode).toBe(410);
    for (const subdomain of [MAIN, "beta"])
      expect((await enter(subdomain, pass)).statusCode).toBe(404);

    const session = sessionIn(await enter(first.copy, pass));
    for (const subdomain of [second.copy, MAIN])
      expect((await me(subdomain, session)).statusCode).toBe(401);
  });
});

describe("the end of a demo", () => {
  it("signs the visitor out at once when the Director stops it, and closes the link", async () => {
    const session = await goIn(second);
    const waiting = await passFor(second);
    expect((await manage(second.id, "stop")).json()).toMatchObject({ state: "stopped" });

    expect((await me(second.copy, session)).statusCode).toBe(401);
    expect((await enter(second.copy, waiting)).json()).toMatchObject({
      error: { code: "demo_ended" },
    });
    expect((await look(second.code)).json()).toMatchObject({ state: "ended" });
    expect((await open(second.code)).statusCode).toBe(410);
  });

  it("comes later when the Director gives more time", async () => {
    await manage(second.id, "extend", { days: 2 });
    const session = await goIn(second);
    expect((await me(second.copy, session)).statusCode).toBe(200);
  });

  it("ends every session with it, a switched account's included", async () => {
    await site.changeLink(first.copy, { endsAt: daysFromNow(1) });
    const session = await goIn(first);
    const accounts = await site.ask(first.copy, "GET", "/api/demo/accounts", { cookie: session });
    const switched = await site.ask(first.copy, "POST", "/api/demo/accounts/switch", {
      cookie: session,
      payload: { userId: accounts.json().at(-1).id },
    });
    expect(switched.statusCode).toBe(200);
    const cookie = switched.cookies.find((each) => each.name === "cps_session")!;
    expect(cookie.expires!.getTime()).toBeLessThanOrEqual(daysFromNow(1).getTime());
  });

  it("closes a link that has run out", async () => {
    await site.changeLink(first.copy, { endsAt: daysFromNow(-0.01) });
    expect((await look(first.code)).json()).toMatchObject({ state: "ended" });
    expect((await open(first.code)).json()).toMatchObject({ error: { code: "demo_ended" } });
  });

  it("makes a deleted link as good as invented", async () => {
    await site.desk("DELETE", `/${first.id}`);
    expect((await look(first.code)).statusCode).toBe(404);
    expect((await open(first.code)).statusCode).toBe(404);
  });
});
