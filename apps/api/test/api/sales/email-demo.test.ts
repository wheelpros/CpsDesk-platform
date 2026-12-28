import type { SentDemo } from "@cpsdesk/contracts";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { startSalesDesk, type SalesDesk } from "./support/sales-desk";

const DEMOS = "/api/sales/demos";

let desk: SalesDesk;

beforeAll(async () => {
  desk = await startSalesDesk();
}, 180_000);

afterEach(() => {
  desk.mail.isDown = false;
  desk.demoSite.refuse();
});

afterAll(async () => {
  await desk?.close();
});

const make = async (visitorName: string) => {
  const answer = await desk.ask("POST", DEMOS, {
    visitorName,
    company: `${visitorName} & Sons`,
    email: `${visitorName.toLowerCase()}@visitor.example`,
    businessType: "accounting",
    days: 7,
  });
  return answer.json<SentDemo>();
};
const email = (id: string) => desk.ask("POST", `${DEMOS}/${id}/email`);
const emailedOf = async (id: string) =>
  (await desk.trail("demo_link")).filter(
    ({ targetId, action }) => targetId === id && action === "demo_link.emailed",
  );

describe("emailing a demo link", () => {
  it("goes to the visitor the demo was made for, and is recorded", async () => {
    const { link, url, request } = await make("Omar");
    expect(desk.mail.lastTo(request.email)).toBeUndefined();
    expect((await email(link.id)).statusCode).toBe(204);

    const letter = desk.mail.lastTo(request.email)!;
    expect(letter.subject).toBe("Your private CpsDesk demo is ready");
    expect(letter.text).toContain(url);
    expect(letter.text).toContain("Hello Omar,");
    const [event] = await emailedOf(link.id);
    expect(event).toMatchObject({ targetLabel: "Omar & Sons", actorRole: "director" });
    expect(JSON.stringify(event)).not.toMatch(/visitor\.example|\/try\//);
  });

  it("says so when the mail server doesn't take it, and doesn't try again", async () => {
    const { link, request } = await make("Unlucky");
    desk.mail.isDown = true;
    const answer = await email(link.id);
    expect(answer.statusCode).toBe(409);
    expect(answer.json()).toMatchObject({ error: { code: "email_not_sent" } });
    expect(await emailedOf(link.id)).toEqual([]);
    desk.mail.isDown = false;
    await desk.mailSettled();
    expect(desk.mail.lastTo(request.email)).toBeUndefined();
  });

  it("isn't sent for a demo that is stopped", async () => {
    const { link, request } = await make("Stopped");
    await desk.ask("POST", `${DEMOS}/${link.id}/stop`);
    const answer = await email(link.id);
    expect([answer.statusCode, answer.json().error.code]).toEqual([409, "demo_not_open"]);
    expect(desk.mail.lastTo(request.email)).toBeUndefined();
  });

  it("needs a demo that is still there", async () => {
    const { link, request } = await make("Late");
    desk.demoSite.links.delete(link.id);
    for (const id of [link.id, crypto.randomUUID(), "not-an-id"])
      expect((await email(id)).statusCode, id).toBe(404);
    expect(desk.mail.lastTo(request.email)).toBeUndefined();
  });
});
