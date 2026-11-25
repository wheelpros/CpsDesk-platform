import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoEmail } from "@cpsdesk/db";
import type {
  GoogleIdentity,
  IdentityProvider,
} from "../../../src/core/auth/google/google-identity";
import { freshAddress, hostOf, startTestApp, type TestApp } from "../support/test-app";

/**
 * Stands in for Google. The "code" Google would return is just the identity
 * we want Google to vouch for, so each test picks who signs in.
 */
const fakeGoogle: IdentityProvider = {
  authorizationUrl: ({ state, nonce, codeVerifier }) => {
    const url = new URL("https://google.test/auth");
    url.search = new URLSearchParams({ state, nonce, verifier: codeVerifier }).toString();
    return url;
  },
  exchange: async (code) => JSON.parse(Buffer.from(code, "base64url").toString()),
};

const codeFor = (identity: Partial<GoogleIdentity>) =>
  Buffer.from(JSON.stringify(identity)).toString("base64url");

let testApp: TestApp;

beforeAll(async () => {
  testApp = await startTestApp({ google: fakeGoogle });
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const inject = (url: string, host: string, cookie?: string) =>
  testApp.app.inject({
    method: "GET",
    url,
    headers: { host, ...(cookie && { cookie }) },
    remoteAddress: freshAddress(),
  });

/** Leaves the agency's page for "Google", returning what the browser now holds. */
async function startAt(subdomain: string, redirect = "/clients") {
  const res = await inject(
    `/api/auth/google/start?redirect=${encodeURIComponent(redirect)}`,
    hostOf(subdomain),
  );
  expect(res.statusCode).toBe(302);
  const google = new URL(res.headers.location as string);
  const browser = res.cookies.find((c) => c.name === "cps_google")!;
  return {
    state: google.searchParams.get("state")!,
    nonce: google.searchParams.get("nonce")!,
    browserCookie: `cps_google=${browser.value}`,
  };
}

/** Google sends the browser back to the shared callback address. */
const callback = (state: string, code?: string) =>
  inject(
    `/api/auth/google/callback?state=${encodeURIComponent(state)}${code ? `&code=${code}` : ""}`,
    "auth.cpsdesk.test",
  );

/** The agency's own host finishes, in the browser that started. */
async function finish(location: string, subdomain: string, cookie?: string) {
  const url = new URL(location);
  return inject(`${url.pathname}${url.search}`, hostOf(subdomain), cookie);
}

async function signInWithGoogle(subdomain: string, identity: Partial<GoogleIdentity>) {
  const attempt = await startAt(subdomain);
  const back = await callback(
    attempt.state,
    codeFor({ nonce: attempt.nonce, emailVerified: true, ...identity }),
  );
  return { attempt, back };
}

describe("signing in with Google", () => {
  it("is offered on the agency page once configured", async () => {
    const res = await inject("/api/agency", hostOf("acme"));
    expect(res.json().signInMethods).toEqual(["password", "google"]);
  });

  it("sends people to Google with PKCE, a nonce and the agency in the state", async () => {
    const res = await inject("/api/auth/google/start", hostOf("acme"));
    const google = new URL(res.headers.location as string);
    expect(google.searchParams.get("state")).toMatch(/^acme\.[\w-]{43}$/);
    expect(google.searchParams.get("nonce")).toMatch(/^[\w-]{43}$/);
    const browser = res.cookies.find((c) => c.name === "cps_google");
    expect(browser).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/api/auth/google" });
  });

  it("signs in an existing person and returns them to the page they wanted", async () => {
    const { attempt, back } = await signInWithGoogle("acme", {
      subject: "google-director-acme",
      email: demoEmail("director", "acme").toUpperCase(),
    });
    expect(back.statusCode).toBe(302);
    expect(back.headers.location).toMatch(
      /^http:\/\/acme\.cpsdesk\.test\/api\/auth\/google\/finish\?code=/,
    );

    const done = await finish(back.headers.location as string, "acme", attempt.browserCookie);
    expect(done.statusCode).toBe(302);
    expect(done.headers.location).toBe("/clients");
    const session = done.cookies.find((c) => c.name === "cps_session")!;
    const me = await inject("/api/auth/me", hostOf("acme"), `cps_session=${session.value}`);
    expect(me.json().email).toBe(demoEmail("director", "acme"));
  });

  it("only finishes in the browser that started", async () => {
    const { back } = await signInWithGoogle("acme", {
      subject: "google-director-acme",
      email: demoEmail("director", "acme"),
    });
    const elsewhere = await finish(back.headers.location as string, "acme");
    expect(elsewhere.headers.location).toBe("/sign-in?error=google");
    expect(elsewhere.cookies.find((c) => c.name === "cps_session")).toBeUndefined();
  });

  it("uses each hand-back code once", async () => {
    const { attempt, back } = await signInWithGoogle("acme", {
      subject: "google-director-acme",
      email: demoEmail("director", "acme"),
    });
    await finish(back.headers.location as string, "acme", attempt.browserCookie);
    const again = await finish(back.headers.location as string, "acme", attempt.browserCookie);
    expect(again.headers.location).toBe("/sign-in?error=google");
  });

  it("never finishes on another agency's host", async () => {
    const { attempt, back } = await signInWithGoogle("acme", {
      subject: "google-director-acme",
      email: demoEmail("director", "acme"),
    });
    const onBeta = await finish(back.headers.location as string, "beta", attempt.browserCookie);
    expect(onBeta.headers.location).toBe("/sign-in?error=google");
  });

  it.each([
    ["an email with no account here", { email: "stranger@gmail.com" }],
    ["another agency's person", { email: demoEmail("director", "beta") }],
    ["an unverified email", { email: demoEmail("admin", "acme"), emailVerified: false }],
    ["a replayed nonce", { email: demoEmail("admin", "acme"), nonce: "not-the-nonce" }],
  ])("turns away %s, back to the sign-in page", async (_, identity) => {
    const { back } = await signInWithGoogle("acme", { subject: "google-x", ...identity });
    expect(back.headers.location).toBe("http://acme.cpsdesk.test/sign-in?error=google");
  });

  it("sticks to the first Google account linked to a person", async () => {
    const first = await signInWithGoogle("acme", {
      subject: "google-admin-acme",
      email: demoEmail("admin", "acme"),
    });
    expect(first.back.headers.location).toContain("/finish?code=");
    const other = await signInWithGoogle("acme", {
      subject: "someone-else",
      email: demoEmail("admin", "acme"),
    });
    expect(other.back.headers.location).toBe("http://acme.cpsdesk.test/sign-in?error=google");
  });

  it("sends a cancelled attempt back to sign-in", async () => {
    const attempt = await startAt("acme");
    const back = await callback(attempt.state);
    expect(back.headers.location).toBe("http://acme.cpsdesk.test/sign-in?error=google");
  });

  it("rejects a state it never issued, or one pointed at another agency", async () => {
    const attempt = await startAt("acme");
    const forged = attempt.state.replace(/^acme\./, "beta.");
    expect((await callback(forged, codeFor({}))).statusCode).toBe(404);
    expect((await callback("acme.made-up", codeFor({}))).statusCode).toBe(404);
  });

  it("keeps the redirect inside the app", async () => {
    const attempt = await startAt("acme", "//evil.example");
    const back = await callback(
      attempt.state,
      codeFor({
        subject: "google-director-acme",
        email: demoEmail("director", "acme"),
        nonce: attempt.nonce,
        emailVerified: true,
      }),
    );
    const done = await finish(back.headers.location as string, "acme", attempt.browserCookie);
    expect(done.headers.location).toBe("/");
  });
});

describe("without Google configured", () => {
  it("is neither offered nor reachable", async () => {
    const plain = await startTestApp();
    try {
      const agency = await plain.app.inject({
        url: "/api/agency",
        headers: { host: hostOf("acme") },
      });
      expect(agency.json().signInMethods).toEqual(["password"]);
      const start = await plain.app.inject({
        url: "/api/auth/google/start",
        headers: { host: hostOf("acme") },
      });
      expect(start.statusCode).toBe(404);
    } finally {
      await plain.close();
    }
  }, 120_000);
});
