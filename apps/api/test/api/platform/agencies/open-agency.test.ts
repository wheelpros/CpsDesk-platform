import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openAgencySchema } from "@cpsdesk/contracts";
import { createDb } from "@cpsdesk/db";
import { create } from "../../../../src/cli/agencies/create";
import type { Mailer, OutgoingMail } from "../../../../src/core/mail/mailer";
import { openAgency, type PlatformAccess } from "../../../../src/platform/agencies/open-agency";
import { freshAddress, hostOf, originOf, startTestApp, type TestApp } from "../../support/test-app";
import { joinedThroughGoogle } from "../../support/google-only";
import { platformAccess } from "../../support/platform-access";

let testApp: TestApp;
const sent: OutgoingMail[] = [];
const mailer: Mailer = { send: async (mail) => void sent.push(mail) };
const brokenMailer: Mailer = { send: () => Promise.reject(new Error("mail server down")) };

beforeAll(async () => {
  testApp = await startTestApp();
}, 120_000);
afterAll(() => testApp?.close());
beforeEach(() => void sent.splice(0));

const access = (overrides: Partial<PlatformAccess> = {}) =>
  platformAccess(testApp, { mailer, ...overrides });

const agency = (subdomain: string, email = `director@${subdomain}.example`) =>
  openAgencySchema.parse({
    subdomain,
    name: `${subdomain} Co`,
    defaultLocale: "en",
    director: { name: "First Director", email },
  });

const post = (subdomain: string, url: string, payload: object) =>
  testApp.app.inject({
    method: "POST",
    url,
    headers: { host: hostOf(subdomain), origin: originOf(subdomain) },
    payload,
    remoteAddress: freshAddress(),
  });

const tokenIn = (mail: OutgoingMail) => /#token=([\w-]{43})/.exec(mail.text)![1]!;
const accept = (subdomain: string, mail: OutgoingMail) =>
  post(subdomain, "/api/invitations/accept", {
    token: tokenIn(mail),
    name: "First Director",
    password: "a-long-first-passphrase",
  });

describe("opening an agency", () => {
  it("makes its address answer at once, and its Director can join", async () => {
    const opened = await openAgency(agency("agency1"), access());
    expect(opened).toMatchObject({
      isNew: true,
      invitation: "sent",
      address: "ok",
      signInUrl: "https://agency1.cpsdesk.test/sign-in",
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.text).toContain("https://agency1.cpsdesk.test/accept-invitation#token=");

    const joined = await accept("agency1", sent[0]!);
    expect(joined.statusCode).toBe(200);
    expect(joined.json()).toMatchObject({ role: "director", email: "director@agency1.example" });
  });

  it("carries on after the mail server failed, without a second agency", async () => {
    const first = await openAgency(agency("agency2"), access({ mailer: brokenMailer }));
    expect(first).toMatchObject({ isNew: true, invitation: "failed" });

    const second = await openAgency(agency("agency2"), access());
    expect(second).toMatchObject({ isNew: false, invitation: "sent", agencyId: first.agencyId });

    expect((await accept("agency2", sent[0]!)).statusCode).toBe(200);
    const third = await openAgency(agency("agency2"), access());
    expect(third).toMatchObject({ isNew: false, invitation: "not_needed" });
    expect(sent).toHaveLength(1);
  });

  it("does not invite a Director who already joined through Google", async () => {
    const request = agency("agency5");
    const { agencyId } = await openAgency(request, access());
    const owner = createDb(testApp.database.ownerUrl, 1);
    await joinedThroughGoogle(owner.db, agencyId, request.director.email);
    await owner.pool.end();

    const again = await openAgency(request, access());
    expect(again).toMatchObject({ isNew: false, invitation: "not_needed" });
    expect(sent).toHaveLength(1);
  });

  it("keeps one agency's invitation from working on another's address", async () => {
    await openAgency(agency("agency3"), access());
    expect((await accept("acme", sent[0]!)).statusCode).toBe(410);
  });

  it("refuses a subdomain another agency has, and sends nothing", async () => {
    await expect(openAgency(agency("acme"), access())).rejects.toThrow(/already has/);
    expect(sent).toEqual([]);
  });

  it("says when the address doesn't reach the agency", async () => {
    const down = (() => Promise.reject(new Error("no route"))) as typeof fetch;
    const opened = await openAgency(agency("agency4"), access({ request: down }));
    expect(opened.address).toBe("unreachable");

    const elsewhere = (() =>
      access().request!("https://acme.cpsdesk.test/api/agency")) as typeof fetch;
    const misrouted = await openAgency(agency("agency4"), access({ request: elsewhere }));
    expect(misrouted.address).toBe("wrong_agency");
  });
});

describe("the create command", () => {
  const argv = (subdomain: string, ...more: string[]) => [
    ...["--subdomain", subdomain, "--name", "Gamma", "--locale", "en"],
    ...["--director-name", "Gamma Director", "--director-email", "director@gamma.example"],
    ...more,
  ];

  it("reports each step", async () => {
    const outcome = await create.run(argv("gamma"), access());
    expect(outcome.isComplete).toBe(true);
    expect(outcome.lines.join("\n")).toContain("https://gamma.cpsdesk.test/sign-in");
  });

  it("refuses a reserved name before touching anything", () => {
    expect(() => create.run(argv("admin"), access())).toThrow(/subdomain: is reserved/);
  });

  it('keeps "portal" for a server that holds one company', async () => {
    expect(() => create.run(argv("portal"), access())).toThrow(/reserved/);
    await expect(create.run(argv("portal", "--dedicated"), access())).rejects.toThrow(
      /holds one company/,
    );
  });
});
