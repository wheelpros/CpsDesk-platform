import { describe, expect, it } from "vitest";
import { loadConfig, takesSignUps } from "../../../../src/config";

const load = (settings: Record<string, string>) =>
  loadConfig({
    DATABASE_URL: "postgres://localhost/cpsdesk",
    BASE_DOMAIN: "cpsdesk.test",
    ...settings,
  });

describe("the sales desk's settings", () => {
  it("leave every other server as it is", () => {
    expect(load({}).SALES_DESK).toBe(false);
    expect(takesSignUps(load({}))).toBe(true);
  });

  it("close sign-up", () => {
    expect(takesSignUps(load({ SALES_DESK: "true" }))).toBe(false);
  });

  it("refuse a demo site, whose accounts are shared and whose two-step sign-in is off", () => {
    expect(() => load({ SALES_DESK: "true", DEMO_MODE: "true" })).toThrow(/SALES_DESK/);
  });

  it("take a key's hash, never the key itself", () => {
    expect(() => load({ DEMO_REQUESTS_KEY_HASH: "a-key-by-mistake" })).toThrow(/KEY_HASH/);
  });
});
