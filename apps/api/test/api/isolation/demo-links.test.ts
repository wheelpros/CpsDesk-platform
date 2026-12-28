import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoCopies, withTenant } from "@cpsdesk/db";
import { signIn } from "../support/test-app";
import { daysFromNow, startDemoSite, type DemoSite } from "../demo/support/demo-site";

const MAIN = "acme";
/** Another agency on the demo site, marked as a visitor's copy. */
const COPY = "beta";

let site: DemoSite;
let director: string;
let visitor: string;
let linkId: string;

beforeAll(async () => {
  site = await startDemoSite();
  director = await signIn(site.app, MAIN);
  visitor = await signIn(site.app, COPY);
  const copyId = await site.idOf(COPY);
  await withTenant(site.owner, copyId, (tx) =>
    tx.insert(demoCopies).values({ agencyId: copyId, endsAt: daysFromNow(3) }),
  );
  await site.addLink("demo-isolated", { readyAt: new Date() });
  linkId = (await site.linkOf("demo-isolated"))!.id;
}, 180_000);

afterAll(async () => {
  await site?.close();
});

describe("private demos across agencies", () => {
  it("answers the main demo's session about its links only on its own address", async () => {
    const own = await site.ask(MAIN, "GET", "/api/demo/links", { cookie: director });
    expect(own.json().total).toBe(1);
    const crossed = await site.ask(COPY, "GET", "/api/demo/links", { cookie: director });
    expect(crossed.statusCode).toBe(401);
  });

  it("shows a visitor's demo nothing of the links, and lets it change none", async () => {
    const list = await site.ask(COPY, "GET", "/api/demo/links", { cookie: visitor });
    expect(list.statusCode).toBe(404);
    for (const [method, url] of [
      ["POST", `/api/demo/links/${linkId}/extend`],
      ["POST", `/api/demo/links/${linkId}/stop`],
      ["DELETE", `/api/demo/links/${linkId}`],
    ] as const) {
      const answer = await site.ask(COPY, method, url, { cookie: visitor, payload: { days: 30 } });
      expect(answer.json(), url).toMatchObject({ error: { code: "demo_refused" } });
    }
    expect(await site.linkOf("demo-isolated")).toMatchObject({
      stoppedAt: null,
      deleteRequestedAt: null,
    });
  });

  it("answers an unknown and a malformed link id alike", async () => {
    for (const id of [crypto.randomUUID(), "not-an-id"]) {
      const answer = await site.ask(MAIN, "POST", `/api/demo/links/${id}/stop`, {
        cookie: director,
      });
      expect(answer.statusCode).toBe(404);
      expect(answer.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
    }
  });

  it("tells what is left only to a session of that very demo", async () => {
    const own = await site.ask(COPY, "GET", "/api/demo/allowance", { cookie: visitor });
    expect(own.json().clients).toEqual({ additions: 5, deletions: 2 });
    const crossed = await site.ask(COPY, "GET", "/api/demo/allowance", { cookie: director });
    expect(crossed.statusCode).toBe(401);
  });
});
