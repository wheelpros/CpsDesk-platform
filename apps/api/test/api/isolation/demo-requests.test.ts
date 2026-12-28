import type { SentDemo } from "@cpsdesk/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSalesDesk, type SalesDesk } from "../sales/support/sales-desk";
import { signIn, startTestApp, hostOf, originOf, type TestApp } from "../support/test-app";

let desk: SalesDesk;
let portal: TestApp;
let requestId: string;

beforeAll(async () => {
  [desk, portal] = await Promise.all([startSalesDesk(), startTestApp()]);
  await desk.send();
  requestId = (await desk.list()).items[0]!.id;
}, 240_000);

afterAll(async () => {
  await Promise.all([desk?.close(), portal?.close()]);
});

const demo = {
  visitorName: "Mine",
  company: "Mine",
  email: "mine@beta.example",
  businessType: "law_firm",
  days: 7,
};
const CHANGES = (id: string) =>
  [
    ["POST", `/api/sales/requests/${id}/status`, { status: "closed" }],
    ["PUT", `/api/sales/requests/${id}/note`, { note: "mine now" }],
    ["POST", `/api/sales/requests/${id}/demo`, demo],
    ["DELETE", `/api/sales/requests/${id}`, undefined],
  ] as const;

describe("demo requests across agencies", () => {
  it("are nobody else's to see or change", async () => {
    const others = await desk.ask("GET", "/api/sales/requests", undefined, "beta");
    expect(others.json()).toMatchObject({ total: 0, items: [], counts: { new: 0 } });
    for (const [method, url, payload] of CHANGES(requestId))
      expect((await desk.ask(method, url, payload, "beta")).statusCode, url).toBe(404);
    expect((await desk.list()).items[0]).toMatchObject({ status: "new", note: null });
    expect(desk.demoSite.links.size).toBe(0);
  });

  it("answers another's id, an unknown one and a malformed one alike", async () => {
    for (const id of [requestId, crypto.randomUUID(), "not-an-id"])
      for (const [method, url, payload] of CHANGES(id)) {
        const answer = await desk.ask(method, url, payload, "beta");
        expect(answer.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
      }
  });

  it("have a demo link nobody else can see or email", async () => {
    const made = await desk.ask("POST", "/api/sales/demos", demo);
    const { id } = made.json<SentDemo>().link;
    for (const linkId of [id, crypto.randomUUID(), "not-an-id"]) {
      const path = `/api/sales/demos/${linkId}`;
      const answers = [
        await desk.ask("GET", `${path}/link`, undefined, "beta"),
        await desk.ask("POST", `${path}/email`, undefined, "beta"),
      ];
      for (const answer of answers) {
        expect(answer.statusCode).toBe(404);
        expect(answer.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
      }
    }
    expect(desk.mail.lastTo(demo.email)).toBeUndefined();
  });

  it("don't exist on a server that is no sales desk", async () => {
    const cookie = await signIn(portal.app, "acme");
    const headers = { host: hostOf("acme"), origin: originOf("acme"), cookie };
    const list = await portal.app.inject({ url: "/api/sales/requests", headers });
    expect(list.statusCode).toBe(404);
    const demos = await portal.app.inject({ url: "/api/sales/demos", headers });
    expect(demos.statusCode).toBe(404);
    const intake = await portal.app.inject({
      method: "POST",
      url: "/api/sales/intake",
      headers: { host: hostOf("acme"), authorization: `Bearer ${desk.requestsKey}` },
      payload: {},
    });
    expect(intake.statusCode).toBe(404);
    const counts = await portal.app.inject({ url: "/api/shell/counts", headers });
    expect(counts.json()).not.toHaveProperty("demoRequests");
  });
});
