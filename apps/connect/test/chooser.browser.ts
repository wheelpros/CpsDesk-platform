import { chromium, type Browser } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { afterAll, beforeAll, expect, it } from "vitest";
import { page as html, styles } from "../src/pages.js";
import { origin } from "../src/oauth/profiles.js";

let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM,
    args: ["--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND"],
  });
});
afterAll(async () => {
  await browser?.close();
});

it.each(["ar", "en"].flatMap((lang) => [true, false].map((phone) => ({ lang, phone }))))(
  "checks $lang keyboard, contrast, and layout on phone=$phone",
  async ({ lang, phone }) => {
    const context = await browser.newContext({
      locale: lang,
      viewport: phone ? { width: 360, height: 780 } : { width: 1280, height: 800 },
      colorScheme: phone ? "dark" : "light",
    });
    try {
      const page = await context.newPage();
      await page.route("**/*", (route) => {
        const req = route.request();
        const url = new URL(req.url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === "/connect.css")
          return route.fulfill({ contentType: "text/css", body: styles });
        return route.fulfill({
          contentType: "text/html",
          body: html(
            lang,
            url.pathname === "/"
              ? undefined
              : { ticket: "fixture", app: "chatgpt", failed: req.method() === "POST" },
          ),
        });
      });
      async function check() {
        expect(await page.locator("html").getAttribute("dir")).toBe(lang === "ar" ? "rtl" : "ltr");
        expect(await page.evaluate("document.documentElement.scrollWidth <= innerWidth")).toBe(
          true,
        );
        const result = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        expect(result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
      }
      await page.goto(origin + "/oauth/authorize");
      await check();
      await page.keyboard.press("Tab");
      expect(await page.locator(":focus").getAttribute("id")).toBe("company");
      await page.keyboard.type("unknown.example");
      await page.keyboard.press("Enter");
      await page.getByRole("alert").waitFor();
      await check();
      await page.goto(origin);
      await check();
    } finally {
      await context.close();
    }
  },
);
