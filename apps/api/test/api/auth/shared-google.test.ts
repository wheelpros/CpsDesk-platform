import { demoEmail } from "@cpsdesk/db";
import type { LoginService } from "@cpsdesk/login/testing" with { "resolution-mode": "import" };
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { freshAddress, hostOf, startTestApp, type TestApp } from "../support/test-app";

let service: LoginService;
let portal: TestApp;

beforeAll(async () => {
  const { startLoginService } = await import("@cpsdesk/login/testing");
  service = await startLoginService({
    ours: `http://${hostOf("acme")}`,
    other: "http://portal.other.example",
  });
  portal = await startTestApp({
    sharedGoogle: { url: service.url, portal: "ours", key: service.keys.ours! },
  });
}, 120_000);

afterAll(async () => {
  await portal?.close();
  await service?.close();
});

const director = {
  subject: "google-director-acme",
  email: demoEmail("director", "acme"),
  emailVerified: true,
  name: "Dina Director",
};

/** Opens an address of the portal, whatever host the redirect named. */
function openPortal(location: string, cookie?: string) {
  const url = new URL(location, `http://${hostOf("acme")}`);
  return portal.app.inject({
    url: url.pathname + url.search,
    headers: { host: url.host, ...(cookie && { cookie }) },
    remoteAddress: freshAddress(),
  });
}

/** Follows one redirect from the shared service, as the browser would. */
async function throughService(url: string | URL): Promise<URL> {
  const response = await fetch(url, { redirect: "manual" });
  expect(response.status).toBe(302);
  return new URL(response.headers.get("location")!);
}

/** Presses the button on the portal and stops at the address it sends the browser to. */
async function pressGoogle() {
  const start = await openPortal("/api/auth/google/start?redirect=%2Fclients");
  const browser = start.cookies.find(({ name }) => name === "cps_google")!;
  return {
    toService: new URL(start.headers.location as string),
    cookie: `cps_google=${browser.value}`,
  };
}

/** Agrees at Google and returns to whichever portal the service names. */
async function agreeAtGoogle(toService: URL, person = director) {
  const { state, code } = service.google.approve(await throughService(toService), person);
  return throughService(`${service.url}/callback?${new URLSearchParams({ state, code })}`);
}

describe("signing in through the shared Google service", () => {
  it("is offered, with nothing secret in the address", async () => {
    const agency = await openPortal("/api/agency");
    expect(agency.json().signInMethods).toEqual(["password", "google"]);

    const { toService } = await pressGoogle();
    expect(toService.origin).toBe(service.url);
    expect([...toService.searchParams.keys()].sort()).toEqual([
      "code_challenge",
      "nonce",
      "portal",
      "state",
    ]);
    expect(toService.href).not.toContain(service.keys.ours);
  });

  it("signs in an existing person on their own portal", async () => {
    const { toService, cookie } = await pressGoogle();
    const back = await agreeAtGoogle(toService);
    expect(back.host).toBe(hostOf("acme"));

    const callback = await openPortal(back.href);
    const done = await openPortal(callback.headers.location as string, cookie);
    expect(done.headers.location).toBe("/clients");
    const session = done.cookies.find(({ name }) => name === "cps_session")!;
    const me = await openPortal("/api/auth/me", `cps_session=${session.value}`);
    expect(me.json().email).toBe(director.email);
  });

  it("passes on the name and email of someone who can only ask for an account", async () => {
    const { toService, cookie } = await pressGoogle();
    const back = await agreeAtGoogle(toService, { ...director, email: "stranger@gmail.com" });
    const callback = await openPortal(back.href);
    const done = await openPortal(callback.headers.location as string, cookie);
    expect(done.headers.location).toBe("/sign-up/google");
    const waiting = done.cookies.find(({ name }) => name === "cps_google_newcomer")!;
    const newcomer = await openPortal(
      "/api/sign-up/google",
      `cps_google_newcomer=${waiting.value}`,
    );
    expect(newcomer.json()).toMatchObject({ email: "stranger@gmail.com", name: "Dina Director" });
  });

  // Someone running another portal starts an attempt here, then has a victim agree to it over there.
  it("refuses a sign-in that a person gave to another portal", async () => {
    const attacker = await pressGoogle();
    attacker.toService.searchParams.set("portal", "other");
    const landed = await agreeAtGoogle(attacker.toService);
    expect(landed.host).toBe("portal.other.example");

    const replayed = await openPortal(`/api/auth/google/callback${landed.search}`);
    expect(replayed.headers.location).toBe(`http://${hostOf("acme")}/sign-in?error=google`);
  });
});

describe("when the shared service can't be reached", () => {
  it("returns people to sign-in, where their password still works", async () => {
    const { toService } = await pressGoogle();
    const back = await agreeAtGoogle(toService);
    await service.close();
    const callback = await openPortal(back.href);
    expect(callback.headers.location).toBe(`http://${hostOf("acme")}/sign-in?error=google`);
  });
});
