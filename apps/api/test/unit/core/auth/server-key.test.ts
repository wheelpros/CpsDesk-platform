import { describe, expect, it } from "vitest";
import { hasServerKey } from "../../../../src/core/auth/server-key";
import { hashToken, newToken } from "../../../../src/core/auth/tokens";

const key = newToken();
const sent = (authorization?: string) => ({ headers: { authorization } });

describe("another server's key", () => {
  it("is known by its hash", () => {
    expect(hasServerKey(sent(`Bearer ${key}`), hashToken(key))).toBe(true);
  });

  it.each([undefined, "", key, `Basic ${key}`, `Bearer ${newToken()}`, `Bearer ${key}x`])(
    "is not %s",
    (authorization) => {
      expect(hasServerKey(sent(authorization), hashToken(key))).toBe(false);
    },
  );

  it("is nobody's when this server was given no hash", () => {
    expect(hasServerKey(sent(`Bearer ${key}`), undefined)).toBe(false);
  });
});
