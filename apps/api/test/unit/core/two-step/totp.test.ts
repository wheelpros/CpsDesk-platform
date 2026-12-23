import { describe, expect, it } from "vitest";
import { toBase32 } from "../../../../src/core/auth/two-step/codes/base32";
import {
  matchingStep,
  timeStepAt,
  totpCode,
  totpUri,
} from "../../../../src/core/auth/two-step/codes/totp";

// The secret and times of RFC 6238, appendix B; six digits instead of its eight.
const secret = Buffer.from("12345678901234567890");
const at = new Date("2026-12-22T10:00:10Z");

describe("authenticator codes", () => {
  it.each([
    [59, "287082"],
    [1111111109, "081804"],
    [1111111111, "050471"],
    [1234567890, "005924"],
    [2000000000, "279037"],
    [20000000000, "353130"],
  ])("match the standard's example at %i seconds", (seconds, code) => {
    expect(totpCode(secret, timeStepAt(new Date(seconds * 1000)))).toBe(code);
  });

  it("work one step early or late, and no further", () => {
    const now = timeStepAt(at);
    for (const step of [now - 1, now, now + 1]) {
      expect(matchingStep(secret, totpCode(secret, step), { at })).toBe(step);
    }
    for (const step of [now - 2, now + 2]) {
      expect(matchingStep(secret, totpCode(secret, step), { at })).toBeNull();
    }
  });

  it("work once", () => {
    const step = matchingStep(secret, totpCode(secret, timeStepAt(at)), { at });
    expect(matchingStep(secret, totpCode(secret, step!), { at, after: step })).toBeNull();
    expect(matchingStep(secret, totpCode(secret, step! + 1), { at, after: step })).toBe(step! + 1);
  });

  it.each(["", "12345", "1234567", "abcdef"])("refuse %j", (code) => {
    expect(matchingStep(secret, code, { at })).toBeNull();
  });

  it("reach the app with the agency's name, whatever its letters", () => {
    expect(toBase32(secret)).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    const uri = new URL(totpUri(secret, "وكالة: بيتا", "a+b@beta.test"));
    expect(uri.searchParams.get("issuer")).toBe("وكالة: بيتا");
    expect(uri.searchParams.get("secret")).toBe(toBase32(secret));
    expect(uri.pathname).toContain("a%2Bb%40beta.test");
  });
});
