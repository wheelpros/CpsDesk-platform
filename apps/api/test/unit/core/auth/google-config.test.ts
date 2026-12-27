import { describe, expect, it } from "vitest";
import { newToken } from "../../../../src/core/auth/tokens";
import {
  directGoogleConfig,
  loadConfig,
  offersGoogle,
  sharedGoogleConfig,
} from "../../../../src/config";

const base = { DATABASE_URL: "postgresql://localhost/demo", BASE_DOMAIN: "cpsdesk.test" };
const shared = {
  GOOGLE_SHARED_URL: "https://login.example",
  GOOGLE_SHARED_PORTAL: "acme",
  GOOGLE_SHARED_KEY: newToken(),
};
const direct = {
  GOOGLE_CLIENT_ID: "client",
  GOOGLE_CLIENT_SECRET: "secret",
  GOOGLE_REDIRECT_URI: "https://portal.example/api/auth/google/callback",
};

describe("Google sign-in settings", () => {
  it("is off without any", () => {
    expect(offersGoogle(loadConfig(base))).toBe(false);
  });

  it("uses the shared service or this server's own client", () => {
    const viaService = loadConfig({ ...base, ...shared });
    expect(sharedGoogleConfig(viaService)?.portal).toBe("acme");
    expect(offersGoogle(viaService)).toBe(true);

    const own = loadConfig({ ...base, ...direct });
    expect(directGoogleConfig(own)?.clientId).toBe("client");
    expect(offersGoogle(own)).toBe(true);
  });

  it.each([
    ["part of the shared settings", { ...shared, GOOGLE_SHARED_KEY: "" }],
    ["both ways at once", { ...shared, ...direct }],
    ["a key that was cut short", { ...shared, GOOGLE_SHARED_KEY: "too-short" }],
  ])("refuses to start with %s", (_, settings) => {
    expect(() => loadConfig({ ...base, ...settings })).toThrow("GOOGLE_SHARED");
  });
});
