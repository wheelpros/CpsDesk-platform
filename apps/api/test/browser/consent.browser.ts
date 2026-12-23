import type { Page } from "@playwright/test";
import { expect, it } from "vitest";
import { authorizationRequest } from "../api/support/mcp/oauth/authorization";
import { issuer } from "../api/support/mcp/oauth/issuer";
import { exchange, invoke } from "../api/support/mcp/requests";
import { checkPage, consentFixture } from "./consent-fixture";

const openBrowser = consentFixture();

async function signIn(page: Page, cookie: string) {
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
}

for (const locale of ["en", "ar", "fr", "de", "es", "it"]) {
  for (const phone of [false, true]) {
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
        await signIn(page, cookie);
        const consent = await page.goto(url.href);
        const agency = locale === "ar" ? "وكالة أكمي" : "Acme Agency";
        expect(await page.title()).toContain(agency);
        const logo = page.getByRole("img", { name: agency });
        const src = await logo.evaluate((image: { naturalWidth: number; currentSrc: string }) =>
          image.naturalWidth > 0 ? image.currentSrc : "",
        );
        expect(src).toContain(issuer + "/api/agency/logo?");
        expect(src.includes("variant=dark")).toBe(phone);
        expect(consent?.headers()["cache-control"]).toBe("no-store");
        expect(consent?.headers()["content-security-policy"]?.split("form-action ")[1]).toBe(
          "'self' " + new URL(redirect_uri).origin,
        );
        expect(await page.locator("h1 bdi").innerText()).toBe(client);
        expect(await page.locator(".app > span > bdi").first().innerText()).toBe(client);
        const domain = page.locator('.app bdi[dir="ltr"]');
        expect(await domain.innerText()).toBe(new URL(redirect_uri).hostname);
        expect(await domain.isVisible()).toBe(true);
        await checkPage(page, locale);
        await page.locator(phone ? 'button[value="deny"]' : 'button[value="allow"]').click();
        await page.waitForURL((url) => url.origin + url.pathname === redirect_uri, {
          timeout: 5000,
        });
        const response = new URL(page.url()).searchParams;
        expect(await page.locator("body").innerText()).toBe("Local OAuth callback");
        expect(response.get("state") === state).toBe(true);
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
