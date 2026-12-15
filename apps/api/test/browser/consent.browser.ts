import type { Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { expect, it } from "vitest";
import { authorizationRequest } from "../api/support/mcp/oauth/authorization";
import { issuer } from "../api/support/mcp/oauth/issuer";
import { exchange, invoke } from "../api/support/mcp/requests";
import { consentFixture } from "./consent-fixture";

const openBrowser = consentFixture();

async function signInAtConsent(page: Page, cookie: string) {
  expect(await page.getByRole("link").count()).toBe(1);
  await page.context().addCookies([
    {
      url: issuer,
      name: "cps_session",
      value: cookie.split("=")[1]!,
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    },
  ]);
  return page.reload();
}
async function checkConsentPage(page: Page, locale: string, client: string) {
  expect(await page.locator("html").getAttribute("lang")).toBe(locale);
  expect(await page.locator("html").getAttribute("dir")).toBe(locale === "ar" ? "rtl" : "ltr");
  expect(await page.locator("h2").innerText()).toBe(client);
  expect(await page.evaluate("document.documentElement.scrollWidth<=innerWidth")).toBe(true);
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
}
for (const locale of ["en", "ar", "fr", "de", "es", "it"]) {
  for (const phone of ["en", "ar"].includes(locale) ? [false, true] : [false]) {
    it("renders and submits " + locale + (phone ? " on phone" : " on desktop"), async () => {
      const { context, cookie, server } = await openBrowser(locale, phone);
      try {
        const page = await context.newPage();
        const client = locale === "ar" || locale === "de" ? "Claude" : "ChatGPT";
        const {
          url,
          client_id,
          redirect_uri,
          state,
          verifier: code_verifier,
        } = authorizationRequest(client);
        const signedOut = await page.goto(url.href);
        expect(signedOut?.headers()["content-security-policy"]?.split("form-action ")[1]).toBe(
          "'self'",
        );
        const consent = await signInAtConsent(page, cookie);
        expect(consent?.headers()["content-security-policy"]?.split("form-action ")[1]).toBe(
          "'self' " + new URL(redirect_uri).origin,
        );
        await checkConsentPage(page, locale, client);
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
