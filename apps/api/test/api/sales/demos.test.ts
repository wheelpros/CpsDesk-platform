import type { DemoLinkList, SentDemo } from "@cpsdesk/contracts";
import { demoEmail } from "@cpsdesk/db";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { hostOf, originOf, signIn } from "../support/test-app";
import { DESK, startSalesDesk, type SalesDesk } from "./support/sales-desk";

const DEMOS = "/api/sales/demos";
const visitor = {
  visitorName: "Omar Saleh",
  company: "Saleh Accounting",
  email: "Omar@Saleh.example",
  industry: "accounting",
  days: 7,
};

let desk: SalesDesk;

beforeAll(async () => {
  desk = await startSalesDesk();
}, 180_000);

afterEach(() => desk.demoSite.refuse());

afterAll(async () => {
  await desk?.close();
});

const make = async (company = visitor.company) => {
  const answer = await desk.ask("POST", DEMOS, { ...visitor, company });
  expect(answer.statusCode).toBe(201);
  return answer.json<SentDemo>();
};
const list = async (query = "") => (await desk.ask("GET", `${DEMOS}${query}`)).json<DemoLinkList>();
const requestOf = async (company: string) => (await desk.list(`?search=${company}`)).items[0];

describe("the desk's demos", () => {
  it("makes one, and keeps the visitor's email to itself", async () => {
    const { link, url } = await make();
    expect(url).toMatch(/\/try\//);
    expect(JSON.stringify([...desk.demoSite.links.values()])).not.toMatch(/saleh\.example/i);
    expect(link.businessType).toBe("accounting");
    expect(await list()).toMatchObject({ items: [link], active: 1, limit: 20 });
    expect(await requestOf("Saleh")).toMatchObject({
      name: "Omar Saleh",
      email: "omar@saleh.example",
      industry: "accounting",
      status: "demo_sent",
      demoLinkId: link.id,
    });
  });

  it("keeps the industry, and picks the closest sample data for it", async () => {
    const answer = await desk.ask("POST", DEMOS, {
      ...visitor,
      company: "Corner Cafe",
      industry: "restaurants",
    });
    const { link, request } = answer.json<SentDemo>();
    expect(request.industry).toBe("restaurants");
    expect(link.businessType).toBe("marketing_agency");
  });

  it("lists only the ones a page asks for", async () => {
    const { link } = await make("Asked for");
    const { items } = await list(`?ids=${link.id}`);
    expect(items.map(({ company }) => company)).toEqual(["Asked for"]);
  });

  it("gives more time, stops and deletes, and records who did", async () => {
    const { link } = await make("Changed");
    const extended = await desk.ask("POST", `${DEMOS}/${link.id}/extend`, { days: 30 });
    expect(Date.parse(extended.json().endsAt)).toBeGreaterThan(Date.parse(link.endsAt));
    const stopped = await desk.ask("POST", `${DEMOS}/${link.id}/stop`);
    expect(stopped.json()).toMatchObject({ state: "stopped" });
    expect((await desk.ask("DELETE", `${DEMOS}/${link.id}`)).statusCode).toBe(204);

    expect(await requestOf("Changed")).toMatchObject({ status: "demo_sent", demoLinkId: null });
    const events = (await desk.trail("demo_link")).filter(({ targetId }) => targetId === link.id);
    expect(events.map(({ action }) => action)).toEqual([
      "demo_link.created",
      "demo_link.extended",
      "demo_link.stopped",
      "demo_link.deleted",
    ]);
    for (const event of events) {
      expect(event).toMatchObject({ targetLabel: "Changed", actorRole: "director" });
      expect(JSON.stringify(event)).not.toContain("saleh.example");
    }
  });

  it("shows a link again, but only when asked for that one", async () => {
    const { link, url, request } = await make("Shown again");
    const saved = () => desk.ask("GET", `${DEMOS}/${link.id}/link`);
    expect((await saved()).json()).toEqual({
      url,
      visitorName: "Omar Saleh",
      email: "omar@saleh.example",
    });
    expect(JSON.stringify([request, await requestOf("Shown again"), await list()])).not.toContain(
      url,
    );
    await desk.ask("DELETE", `${DEMOS}/${link.id}`);
    expect((await saved()).statusCode).toBe(404);
  });

  it("is only for the Director", async () => {
    const cookie = await signIn(desk.app, DESK, undefined, demoEmail("super_admin", DESK));
    const headers = { host: hostOf(DESK), origin: originOf(DESK), cookie };
    expect((await desk.app.inject({ url: DEMOS, headers })).statusCode).toBe(403);
  });
});

describe("answering a request with a demo", () => {
  const typed = {
    visitorName: "Layla H.",
    company: "Haddad & Sons",
    email: "office@haddad.example",
    industry: "law_firm",
    days: 14,
  };
  const requestFrom = async (name: string) => {
    await desk.send({ name, company: "Haddad Legal", email: "layla@haddad.example" });
    return (await desk.list(`?search=${name}`)).items[0]!;
  };
  const answer = (id: string) => desk.ask("POST", `/api/sales/requests/${id}/demo`, typed);

  it("marks it as sent, with the details as they were checked", async () => {
    const { id } = await requestFrom("Layla");
    const reply = await answer(id);
    expect(reply.statusCode).toBe(201);
    const { link, url, request } = reply.json<SentDemo>();
    expect(url).toMatch(/\/try\//);
    expect(link).toMatchObject({ visitorName: "Layla H.", days: 14 });
    expect(request).toMatchObject({
      id,
      name: "Layla H.",
      company: "Haddad & Sons",
      email: "office@haddad.example",
      industry: "law_firm",
      status: "demo_sent",
      demoLinkId: link.id,
    });
    const events = await desk.trail("demo_link");
    expect(events.at(-1)).toMatchObject({ action: "demo_link.created", targetId: link.id });
  });

  it("makes one demo, even when it is asked for twice at once", async () => {
    const { id } = await requestFrom("Twice");
    const before = desk.demoSite.links.size;
    const answers = await Promise.all([answer(id), answer(id)]);
    expect(answers.map(({ statusCode }) => statusCode).sort()).toEqual([201, 409]);
    expect(desk.demoSite.links.size).toBe(before + 1);
    expect((await answer(id)).json()).toMatchObject({ error: { code: "demo_already_sent" } });
  });

  it("can make another once the first is deleted", async () => {
    const { id } = await requestFrom("Again");
    const { link } = (await answer(id)).json<SentDemo>();
    await desk.ask("DELETE", `${DEMOS}/${link.id}`);
    expect((await answer(id)).statusCode).toBe(201);
  });

  it("can make another when the first went without the desk hearing of it", async () => {
    const { id } = await requestFrom("Unheard");
    const { link } = (await answer(id)).json<SentDemo>();
    desk.demoSite.links.delete(link.id);
    expect((await desk.ask("DELETE", `${DEMOS}/${link.id}`)).statusCode).toBe(204);
    expect((await answer(id)).statusCode).toBe(201);
  });

  it("leaves the request as it was when the demo can't be made", async () => {
    const { id } = await requestFrom("Unlucky");
    desk.demoSite.refuse(503);
    expect((await answer(id)).statusCode).toBe(409);
    expect((await desk.list("?search=Unlucky")).items[0]).toMatchObject({
      status: "new",
      demoLinkId: null,
      company: "Haddad Legal",
    });
  });
});

describe("when the demo site refuses", () => {
  const codeOf = async (method: "GET" | "POST" | "DELETE", path = "", payload?: object) => {
    const answer = await desk.ask(method, `${DEMOS}${path}`, payload);
    return [answer.statusCode, answer.json().error?.code];
  };

  it("passes on what the page can do something about", async () => {
    const { link } = await make("Refused");
    desk.demoSite.refuse(409, "demo_links_full");
    expect(await codeOf("POST", "", { ...visitor, company: "No place" })).toEqual([
      409,
      "demo_links_full",
    ]);
    expect(await requestOf("No place")).toBeUndefined();
    desk.demoSite.refuse(409, "demo_gone");
    expect(await codeOf("POST", `/${link.id}/extend`, { days: 1 })).toEqual([409, "demo_gone"]);
    desk.demoSite.refuse();
    expect(await codeOf("DELETE", `/${crypto.randomUUID()}`)).toEqual([404, "not_found"]);
    expect(await codeOf("POST", "/not-an-id/stop")).toEqual([404, "not_found"]);
  });

  it("says the site isn't answering for anything else, and changes nothing here", async () => {
    for (const status of [401, 500, 503]) {
      desk.demoSite.refuse(status);
      expect(await codeOf("GET")).toEqual([409, "demo_site_down"]);
      expect(await codeOf("POST", "", { ...visitor, company: "Not made" })).toEqual([
        409,
        "demo_site_down",
      ]);
    }
    expect(await requestOf("Not made")).toBeUndefined();
    await desk.demoSite.close();
    expect(await codeOf("GET")).toEqual([409, "demo_site_down"]);
    expect((await desk.ask("GET", "/api/sales/requests")).statusCode).toBe(200);
  });
});
