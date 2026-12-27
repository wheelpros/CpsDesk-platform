import { describe, expect, it } from "vitest";
import { readConfig } from "../src/config.js";

const portal = { id: "acme", origin: "https://portal.acme.example", keyHash: "a".repeat(64) };
const valid = {
  NODE_ENV: "production",
  LOGIN_PUBLIC_URL: "https://login.example",
  LOGIN_GOOGLE_CLIENT_ID: "client",
  LOGIN_GOOGLE_CLIENT_SECRET: "do-not-print-me",
  LOGIN_TRUSTED_PROXY: "10.0.0.0/8",
  LOGIN_PORTALS: JSON.stringify([portal]),
};

describe("readConfig", () => {
  it("reads the approved portals", () => {
    expect(readConfig(valid)).toMatchObject({ LOGIN_PORTALS: [portal], LOGIN_PORT: 3300 });
  });

  it.each([
    ["no trusted proxy", { LOGIN_TRUSTED_PROXY: "" }],
    [
      "a plain http portal",
      { LOGIN_PORTALS: JSON.stringify([{ ...portal, origin: "http://a.b" }]) },
    ],
    [
      "a portal address with a path",
      { LOGIN_PORTALS: JSON.stringify([{ ...portal, origin: "https://a.b/c" }]) },
    ],
    ["the same portal twice", { LOGIN_PORTALS: JSON.stringify([portal, portal]) }],
    ["a dot in a portal id", { LOGIN_PORTALS: JSON.stringify([{ ...portal, id: "a.b" }]) }],
    [
      "a key instead of its hash",
      { LOGIN_PORTALS: JSON.stringify([{ ...portal, keyHash: "do-not-print-me" }]) },
    ],
    ["broken JSON", { LOGIN_PORTALS: "[do-not-print-me" }],
  ])("refuses %s in production, without printing any value", (_, change) => {
    const read = () => readConfig({ ...valid, ...change });
    expect(read).toThrow(/^Invalid sign-in service configuration/);
    expect(read).not.toThrow(/do-not-print-me/);
  });
});
