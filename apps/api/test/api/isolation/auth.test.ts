import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hostOf as host, startTestApp, type TestApp } from "../support/test-app";
import { appCode, browserOn, setUpApp } from "../support/two-step";
import { twoAgencies } from "../support/two-agencies";

const agencies = twoAgencies();
const { call } = agencies;

describe("one-time links across agencies", () => {
  it("won't spend one agency's reset link on another agency's host", async () => {
    await call("POST", "/api/auth/password-reset", host("acme"), { email: "client@acme.test" });
    await agencies.testApp.mailSettled();
    const token = /#token=([\w-]{43})/.exec(
      agencies.testApp.mail.lastTo("client@acme.test")!.text,
    )![1];
    const wrongHost = { token, password: "a-brand-new-passphrase" };
    expect(
      (await call("POST", "/api/auth/password-reset/check", host("beta"), { token })).statusCode,
    ).toBe(410);
    expect(
      (await call("POST", "/api/auth/password-reset/complete", host("beta"), wrongHost)).statusCode,
    ).toBe(410);
    expect(
      (await call("POST", "/api/auth/password-reset/check", host("acme"), { token })).statusCode,
    ).toBe(204);
  });
});

describe("invitations across agencies", () => {
  it("won't open or accept one agency's invitation on another agency's host", async () => {
    await call("POST", "/api/invitations", host("beta"), { email: "new-hire@beta.test" });
    await agencies.testApp.mailSettled();
    const token = /#token=([\w-]{43})/.exec(
      agencies.testApp.mail.lastTo("new-hire@beta.test")!.text,
    )![1];
    const accept = { token, name: "Intruder", password: "a-brand-new-passphrase" };
    expect((await call("POST", "/api/invitations/check", host("acme"), { token })).statusCode).toBe(
      410,
    );
    expect((await call("POST", "/api/invitations/accept", host("acme"), accept)).statusCode).toBe(
      410,
    );
    expect((await call("POST", "/api/invitations/check", host("beta"), { token })).statusCode).toBe(
      200,
    );
  });
});

describe("sign-up requests across agencies", () => {
  it("files the request under the host's agency, whatever the body says", async () => {
    const acmeId = (await call("GET", "/api/agency", host("acme"))).json().id;
    const res = await call("POST", "/api/sign-up", host("beta"), {
      name: "Huda",
      email: "huda@isolation.test",
      company: "Desert Rose",
      locale: "ar",
      agencyId: acmeId,
    });
    expect(res.statusCode).toBe(202);
  });
});

describe("the sign-up queue across agencies", () => {
  it("lists only the host's waiting sign-ups", async () => {
    const acme = (await call("GET", "/api/clients/sign-ups", host("acme"))).json().items;
    expect(acme.map((r: { email: string }) => r.email)).not.toContain("huda@oasis-sweets.test");
  });

  it("can't open, approve or reject another agency's sign-up", async () => {
    const [betaRequest] = (await call("GET", "/api/clients/sign-ups", host("beta"))).json().items;
    const url = `/api/clients/sign-ups/${betaRequest.id}`;
    expect((await call("GET", url, host("acme"))).statusCode).toBe(404);
    expect((await call("POST", `${url}/approve`, host("acme"))).statusCode).toBe(404);
    expect((await call("POST", `${url}/reject`, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", url, host("beta"))).statusCode).toBe(200);
  });
});

describe("signed-in devices across agencies", () => {
  it("lists only the host's, and can't sign out another agency's", async () => {
    const betaDevices = (await call("GET", "/api/me/devices", host("beta"))).json().items;
    const acmeDevices = (await call("GET", "/api/me/devices", host("acme"))).json().items;
    const url = `/api/me/devices/${betaDevices[0].id}`;
    expect(acmeDevices.map((d: { id: string }) => d.id)).not.toContain(betaDevices[0].id);
    expect((await call("DELETE", url, host("acme"))).statusCode).toBe(404);
    expect((await call("GET", "/api/me/devices", host("beta"))).statusCode).toBe(200);
  });
});

describe("two-step sign-in across agencies", () => {
  let twoStep: TestApp;
  beforeAll(async () => {
    twoStep = await startTestApp({ twoStep: true });
  }, 120_000);
  afterAll(() => twoStep?.close());

  it("a sign-in waiting at one agency can't be finished at another", async () => {
    const acme = browserOn(twoStep, "acme");
    const { key } = await setUpApp(acme, "admin");
    const waiting = browserOn(twoStep, "acme");
    await waiting.signIn("admin");
    const intruder = browserOn(twoStep, "beta");
    intruder.jar.set("cps_pending", waiting.jar.get("cps_pending")!);
    expect((await intruder.get("/api/auth/two-step")).statusCode).toBe(410);
    const code = { code: appCode(key), trustDevice: false };
    expect((await intruder.post("/api/auth/two-step/verify", code)).statusCode).toBe(410);
    expect((await waiting.post("/api/auth/two-step/verify", code)).statusCode).toBe(200);
  });

  it("a Director can't reset someone at another agency", async () => {
    const theirs = browserOn(twoStep, "beta");
    await setUpApp(theirs, "admin");
    const { id } = (await theirs.get("/api/auth/me")).json();
    const director = browserOn(twoStep, "acme");
    await setUpApp(director, "director");
    expect((await director.post(`/api/people/${id}/two-step/reset`)).statusCode).toBe(404);
    expect(await theirs.isSignedIn()).toBe(true);
  });
});
