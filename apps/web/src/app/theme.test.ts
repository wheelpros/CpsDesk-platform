import { afterEach, describe, expect, it } from "vitest";
import { isDark, parseTheme, setTheme } from "./theme";

describe("parseTheme", () => {
  it("keeps a known choice and falls back to System", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("sepia")).toBe("system");
    expect(parseTheme(null)).toBe("system");
  });
});

describe("isDark", () => {
  it("lets an explicit choice win over the device", () => {
    expect(isDark("light", true)).toBe(false);
    expect(isDark("dark", false)).toBe(true);
  });

  it("follows the device on System", () => {
    expect(isDark("system", true)).toBe(true);
    expect(isDark("system", false)).toBe(false);
  });
});

describe("setTheme", () => {
  afterEach(() => localStorage.clear());

  it("applies the choice to <html> and remembers it", () => {
    window.matchMedia ??= ((query: string) => ({
      matches: false,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia;
    setTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("cpsdesk.theme")).toBe("dark");
    setTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
