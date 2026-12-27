import { randomBytes } from "node:crypto";
import { pkceChallenge } from "@cpsdesk/google-identity";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { HOST, keys, person, startService, type PortalName } from "./fixture.js";

let service: ReturnType<typeof startService>;
beforeEach(() => void (service = startService()));
afterEach(() => service.app.close());

const token = () => randomBytes(32).toString("base64url");
const newAttempt = () => ({ state: `acme.${token()}`, nonce: token(), verifier: token() });
type Attempt = ReturnType<typeof newAttempt>;

const queryFor = (portal: string, attempt: Attempt) => ({
  portal,
  state: attempt.state,
  nonce: attempt.nonce,
  code_challenge: pkceChallenge(attempt.verifier),
});

/** Through Google and back, ending with where the browser lands. */
async function throughGoogle(portal: PortalName, attempt: Attempt) {
  const out = await service.get("/authorize", queryFor(portal, attempt));
  const answer = service.google.approve(new URL(out.headers.location as string), person);
  const back = await service.get("/callback", answer);
  return new URL(back.headers.location as string);
}

describe("signing in through the shared address", () => {
  it("brings the browser back to its own portal and tells that portal who it was", async () => {
    const attempt = newAttempt();
    const landed = await throughGoogle("alpha", attempt);
    expect(landed.origin + landed.pathname).toBe(
      "https://portal.alpha.example/api/auth/google/callback",
    );
    expect(landed.searchParams.get("state")).toBe(attempt.state);

    const code = landed.searchParams.get("code")!;
    const answer = await service.redeem("alpha", code, attempt.verifier, keys.alpha);
    expect(answer.statusCode).toBe(200);
    expect(answer.json()).toEqual({ ...person, nonce: attempt.nonce });
  });

  it("returns a cancelled attempt without a code", async () => {
    const attempt = newAttempt();
    const back = await service.get("/callback", {
      state: `alpha.${attempt.state}`,
      error: "access_denied",
    });
    const landed = new URL(back.headers.location as string);
    expect(Object.fromEntries(landed.searchParams)).toEqual({ state: attempt.state });
  });

  it("reports each step without saying who signed in", async () => {
    const attempt = newAttempt();
    const landed = await throughGoogle("alpha", attempt);
    const code = landed.searchParams.get("code")!;
    await service.redeem("alpha", code, attempt.verifier, keys.alpha);
    expect(service.events).toEqual([
      { step: "authorize", portal: "alpha", outcome: "sent_to_google" },
      { step: "callback", portal: "alpha", outcome: "answered" },
      { step: "token", portal: "alpha", outcome: "signed_in" },
    ]);
  });
});

describe("keeping portals apart", () => {
  // Alpha copies the attempt Beta gave it, so Beta would accept the answer as its own.
  it("refuses a sign-in started for one portal and redeemed by another", async () => {
    const attemptAtBeta = newAttempt();
    const landed = await throughGoogle("alpha", attemptAtBeta);
    const code = landed.searchParams.get("code")!;
    const answer = await service.redeem("beta", code, attemptAtBeta.verifier, keys.beta);
    expect(answer.statusCode).toBe(403);
    expect(answer.json()).toEqual({ error: "other_portal" });
  });

  it("refuses it after the portal in the state is changed too", async () => {
    const attempt = newAttempt();
    const out = await service.get("/authorize", queryFor("alpha", attempt));
    const { state, code } = service.google.approve(new URL(out.headers.location as string), person);
    const back = await service.get("/callback", { state: state.replace("alpha.", "beta."), code });
    expect(new URL(back.headers.location as string).host).toBe("portal.beta.example");
    const answer = await service.redeem("beta", code, attempt.verifier, keys.beta);
    expect(answer.statusCode).toBe(403);
  });

  it.each([
    ["no key", undefined],
    ["another portal's key", keys.beta],
    ["a made-up key", token()],
  ])("answers nobody with %s, and leaves the code unused", async (_, key) => {
    const attempt = newAttempt();
    const code = (await throughGoogle("alpha", attempt)).searchParams.get("code")!;
    expect((await service.redeem("alpha", code, attempt.verifier, key)).statusCode).toBe(401);
    expect((await service.redeem("alpha", code, attempt.verifier, keys.alpha)).statusCode).toBe(
      200,
    );
  });

  it("needs the verifier, and takes each code once", async () => {
    const attempt = newAttempt();
    const stolen = (await throughGoogle("alpha", attempt)).searchParams.get("code")!;
    expect((await service.redeem("alpha", stolen, token(), keys.alpha)).statusCode).toBe(502);

    const code = (await throughGoogle("alpha", attempt)).searchParams.get("code")!;
    await service.redeem("alpha", code, attempt.verifier, keys.alpha);
    const again = await service.redeem("alpha", code, attempt.verifier, keys.alpha);
    expect(again.statusCode).toBe(502);
  });
});

describe("requests it turns away", () => {
  it("never sends a browser anywhere for a portal it doesn't know", async () => {
    const attempt = newAttempt();
    const out = await service.get("/authorize", queryFor("stranger", attempt));
    const back = await service.get("/callback", { state: `stranger.${attempt.state}`, code: "c" });
    const unbound = await service.get("/callback", { state: "no-portal", code: "c" });
    for (const answer of [out, back, unbound]) {
      expect(answer.statusCode).toBe(404);
      expect(answer.headers.location).toBeUndefined();
    }
  });

  it.each([
    ["an address to return to", { redirect_uri: "https://evil.example" }],
    ["a malformed challenge", { code_challenge: "short" }],
    ["a malformed state", { state: "has spaces in it, and commas" }],
  ])("refuses %s", async (_, change) => {
    const query = { ...queryFor("alpha", newAttempt()), ...change };
    expect((await service.get("/authorize", query)).statusCode).toBe(400);
  });

  it("answers only on its own address, apart from the health check", async () => {
    const query = queryFor("alpha", newAttempt());
    expect((await service.get("/authorize", query, "other.example")).statusCode).toBe(400);
    expect((await service.get("/health", {}, "127.0.0.1:3300")).json()).toEqual({ status: "ok" });
  });

  it("limits how often one address can start", async () => {
    const query = queryFor("alpha", newAttempt());
    const statuses = [];
    for (let i = 0; i < 91; i++) statuses.push((await service.get("/authorize", query)).statusCode);
    expect(statuses.slice(0, 90).every((status) => status === 302)).toBe(true);
    expect(statuses[90]).toBe(429);
  });

  it("is never cached and leaks no address to other sites", async () => {
    const { headers } = await service.app.inject({ url: "/health", headers: { host: HOST } });
    expect(headers["cache-control"]).toBe("no-store");
    expect(headers["referrer-policy"]).toBe("no-referrer");
  });
});
