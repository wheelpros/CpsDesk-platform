import { createHash } from "node:crypto";
import { chromium, type Browser } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { beforeAll, afterAll, expect, it } from "vitest";
import { newToken } from "../../src/core/auth/tokens";
import { replica } from "../api/support/mcp/replica";
import { signIn, startTestApp, type TestApp } from "../api/support/test-app";
import { issuer, resource } from "../api/support/mcp/oauth/issuer";
import { exchange, invoke } from "../api/support/mcp/requests";

let portal: TestApp;
let server: Awaited<ReturnType<typeof replica>>;
let browser: Browser;
let cookie: string;
beforeAll(async () => {
  portal = await startTestApp({ pilot: true, redis: true });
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

for (const locale of ["en", "ar", "fr", "de", "es", "it"]) {
  for (const phone of ["en", "ar"].includes(locale) ? [false, true] : [false]) {
    it("renders and submits " + locale + (phone ? " on phone" : " on desktop"), async () => {
      const context = await browser.newContext({
        ignoreHTTPSErrors: true,
        locale,
        colorScheme: phone ? "dark" : "light",
        viewport: phone ? { width: 360, height: 780 } : { width: 1280, height: 800 },
      });
      try {
        const page = await context.newPage();
        const claude = locale === "ar" || locale === "de";
        const client_id = claude ? "cpsdesk-claude" : "cpsdesk-chatgpt";
        const redirect_uri = claude
          ? "https://claude.ai/api/mcp/auth_callback"
          : "https://chatgpt.com/connector_platform_oauth_redirect";
        const code_verifier = newToken();
        const state = newToken();
        const params = new URLSearchParams({
          client_id,
          resource,
          state,
          redirect_uri,
          scope: "whoami",
          response_type: "code",
          code_challenge_method: "S256",
          code_challenge: createHash("sha256").update(code_verifier).digest("base64url"),
        });

        await page.goto(issuer + "/api/oauth/authorize?" + params);
        expect(await page.getByRole("link").count()).toBe(1);
        await context.addCookies([
          {
            url: issuer,
            name: "cps_session",
            value: cookie.split("=")[1]!,
            httpOnly: true,
            secure: true,
            sameSite: "Lax",
          },
        ]);
        await page.reload();
        expect(await page.locator("html").getAttribute("lang")).toBe(locale);
        expect(await page.locator("html").getAttribute("dir")).toBe(
          locale === "ar" ? "rtl" : "ltr",
        );
        expect(await page.locator("h2").innerText()).toBe(claude ? "Claude" : "ChatGPT");
        expect(await page.evaluate("document.documentElement.scrollWidth<=innerWidth")).toBe(true);
        const scan = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        expect(scan.violations.map((v) => v.id)).toEqual([]);
        await page.locator(phone ? 'button[value="deny"]' : 'button[value="allow"]').click();
        await page.waitForURL((url) => url.origin + url.pathname === redirect_uri, {
          timeout: 5000,
        });
        const response = new URL(page.url()).searchParams;
        expect(await page.locator("body").innerText()).toBe("Local OAuth callback");
        expect(response.get("state")).toBe(state);
        expect(response.get("iss")).toBe(issuer);
        if (phone) {
          expect(response.get("error")).toBe("access_denied");
          expect(response.has("code")).toBe(false);
          return;
        }
        const result = await exchange(server.fetch, {
          client_id,
          redirect_uri,
          grant_type: "authorization_code",
          code_verifier,
          code: response.get("code") ?? "",
        });
        expect(result.status).toBe(200);
        const pair = (await result.json()) as { access_token: string };
        expect((await invoke(server.fetch, pair.access_token)).status).toBe(200);
      } finally {
        await context.close();
      }
    });
  }
}
