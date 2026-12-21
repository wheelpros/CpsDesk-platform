import { expect, it } from "vitest";
import { LOCALES } from "@cpsdesk/contracts";
import { page } from "../src/pages.js";
it.each(LOCALES)(
  "renders the %s company prompt and setup guide without any portal credentials",
  (lang) => {
    const html = page(lang + "-XX", { app: "claude", ticket: "fixture", failed: true });
    expect(html).toContain('lang="' + lang + '" dir="' + (lang === "ar" ? "rtl" : "ltr") + '"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('for="company"');
    expect(html).not.toContain('type="password"');
    expect(page(lang)).toContain("https://mcp.cpsdesk.com/mcp");
  },
);
