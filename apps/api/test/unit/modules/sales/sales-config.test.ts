import { describe, expect, it } from "vitest";
import { loadConfig, takesSignUps } from "../../../../src/config";
import { hashToken, newToken } from "../../../../src/core/auth/tokens";

const load = (settings: Record<string, string>) =>
  loadConfig({
    DATABASE_URL: "postgres://localhost/cpsdesk",
    BASE_DOMAIN: "cpsdesk.test",
    ...settings,
  });

const DESK = {
  SALES_DESK: "true",
  DEMO_SITE_URL: "https://demo.cpsdesk.test",
  DEMO_SITE_KEY: newToken(),
};

describe("the sales desk's settings", () => {
  it("leave every other server as it is", () => {
    expect(load({}).SALES_DESK).toBe(false);
    expect(takesSignUps(load({}))).toBe(true);
  });

  it("close sign-up", () => {
    expect(takesSignUps(load(DESK))).toBe(false);
  });

  it("refuse a demo site, whose accounts are shared and whose two-step sign-in is off", () => {
    expect(() => load({ ...DESK, DEMO_MODE: "true" })).toThrow(/SALES_DESK/);
  });

  it("need the demo site's address and key, and https in production", () => {
    expect(() => load({ ...DESK, DEMO_SITE_KEY: "" })).toThrow(/DEMO_SITE_URL/);
    expect(() => load({ ...DESK, DEMO_SITE_KEY: hashToken("the hash by mistake") })).toThrow(
      /DEMO_SITE_KEY/,
    );
    const live = { NODE_ENV: "production", DEMO_SITE_URL: "http://demo.cpsdesk.test" };
    expect(() => load({ ...DESK, ...live })).toThrow(/must use https/);
  });

  it("take a key's hash, never the key itself", () => {
    expect(() => load({ DEMO_REQUESTS_KEY_HASH: "a-key-by-mistake" })).toThrow(/KEY_HASH/);
  });
});
