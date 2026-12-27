import { describe, expect, it } from "vitest";
import { identityFromIdToken, pkceChallenge } from "../src";

const NOW = Date.UTC(2026, 10, 22);
const CLIENT = "client-123";

const token = (claims: Record<string, unknown>) =>
  ["header", Buffer.from(JSON.stringify(claims)).toString("base64url"), "signature"].join(".");

const valid = {
  iss: "https://accounts.google.com",
  aud: CLIENT,
  exp: NOW / 1000 + 60,
  sub: "1234",
  email: "Person@Example.com",
  email_verified: true,
  nonce: "n",
  name: " Pat Person ",
};

describe("identityFromIdToken", () => {
  it("reads a valid token, lower-casing the email", () => {
    expect(identityFromIdToken(token(valid), CLIENT, NOW)).toEqual({
      subject: "1234",
      email: "person@example.com",
      emailVerified: true,
      nonce: "n",
      name: "Pat Person",
    });
  });

  it.each([
    ["missing", undefined, null],
    ["blank", "  ", null],
    ["not text", 7, null],
    ["very long", "n".repeat(400), "n".repeat(150)],
  ])("copes with a name that is %s", (_, name, expected) => {
    expect(identityFromIdToken(token({ ...valid, name }), CLIENT, NOW).name).toBe(expected);
  });

  it.each([
    ["another issuer", { iss: "https://evil.example" }],
    ["another client", { aud: "someone-else" }],
    ["an expired token", { exp: NOW / 1000 - 1 }],
    ["no subject", { sub: undefined }],
  ])("refuses %s", (_, change) => {
    expect(() => identityFromIdToken(token({ ...valid, ...change }), CLIENT, NOW)).toThrow();
  });

  it("only trusts email_verified when it is exactly true", () => {
    const identity = identityFromIdToken(token({ ...valid, email_verified: "true" }), CLIENT, NOW);
    expect(identity.emailVerified).toBe(false);
  });

  it("refuses a malformed token", () => {
    expect(() => identityFromIdToken("nope", CLIENT, NOW)).toThrow();
  });
});

describe("pkceChallenge", () => {
  it("matches the RFC 7636 example", () => {
    expect(pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
  });
});
