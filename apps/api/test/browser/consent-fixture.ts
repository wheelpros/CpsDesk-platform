import type { AccessScope } from "@cpsdesk/contracts";
import { chromium, type Browser, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { beforeAll, afterAll, expect } from "vitest";
import { replica } from "../api/support/mcp/replica";
import { allowApps } from "../api/support/mcp/policy";
import { signIn, startTestApp, type TestApp } from "../api/support/test-app";
export function consentFixture({
  cimd = false,
  clientAccounts = false,
  access = [] as AccessScope[],
} = {}) {
  let portal: TestApp;
  let server: Awaited<ReturnType<typeof replica>>;
  let browser: Browser;
  let cookie: string;
  beforeAll(async () => {
    portal = await startTestApp({
      pilot: true,
      redis: true,
      coreReads: access.length > 0,
      clientAccounts,
      teamForms: access.includes("team_forms:read"),
      formDeletion: access.includes("form_deletion:write"),
      pageTools: access.includes("team_work:read"),
      adminChanges: access.includes("staff:write"),
      images: access.includes("branding:write"),
      shared: clientAccounts || access.includes("website:write"),
      changes: clientAccounts || access.includes("content:write"),
      staffReads: access.includes("messages:read"),
    });
    if (cimd) portal.config.MCP_OAUTH_CIMD = true;
    await allowApps(portal, undefined, undefined, access, clientAccounts);
    server = await replica(portal);
    cookie = await signIn(portal.app, "demo");
    browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM,
      args: [
        "--no-proxy-server",
        "--host-resolver-rules=MAP *:443 127.0.0.1:" + server.port + ",MAP * ~NOTFOUND",
      ],
    });
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
    await portal?.close();
  });

  return async (locale: string, phone: boolean) => {
    const context = await browser.newContext({
      ignoreHTTPSErrors: true,
      locale,
      colorScheme: phone ? "dark" : "light",
      viewport: phone ? { width: 360, height: 780 } : { width: 1280, height: 800 },
    });

    return { context, cookie, server };
  };
}

export async function checkPage(page: Page, locale: string) {
  expect(await page.locator("html").getAttribute("lang")).toBe(locale);
  expect(await page.locator("html").getAttribute("dir")).toBe(locale === "ar" ? "rtl" : "ltr");
  expect(await page.evaluate("document.documentElement.scrollWidth <= innerWidth")).toBe(true);
  // Match the web suite. Measure the final colours after dialog fades, ignoring endless spinners.
  await page.evaluate(`Promise.all(document.getAnimations()
    .filter(animation => animation.effect?.getComputedTiming().endTime !== Infinity)
    .map(animation => animation.finished.catch(() => undefined)))`);
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(scan.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}
