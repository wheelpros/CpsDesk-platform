import { describe, expect, it } from "vitest";
import { readToken } from "./use-link-token";

const TOKEN = "a".repeat(40) + "_-Z";

describe("readToken", () => {
  it("reads the token from the fragment", () => {
    expect(readToken(`#token=${TOKEN}`)).toBe(TOKEN);
  });

  it.each(["", "#", "#token=", "#token=short", `#token=${TOKEN}x`, `#other=${TOKEN}`])(
    "ignores %s",
    (hash) => {
      expect(readToken(hash)).toBeNull();
    },
  );
});
