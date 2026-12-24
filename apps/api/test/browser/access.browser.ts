import {
  ADMIN_SCOPES,
  FORM_DELETION_SCOPES,
  IMAGE_SCOPES,
  PAGE_SCOPES,
  SHARED_SCOPES,
  TEAM_FORM_SCOPES,
  WRITE_SCOPES,
  type AccessScope,
} from "@cpsdesk/contracts";
import { expect, it } from "vitest";
import { authorizationRequest } from "../api/support/mcp/oauth/authorization";
import { issuer } from "../api/support/mcp/oauth/issuer";
import { exchange } from "../api/support/mcp/requests";
import { checkPage, consentFixture } from "./consent-fixture";

const areas: AccessScope[] = [
  "clients:read",
  "projects:read",
  "notifications:read",
  "announcements:read",
  "client_notes:read",
  "forms:read",
  "inquiries:read",
  "reports:read",
  "messages:read",
  "tracking:read",
  "settings:read",
  "permissions:read",
  ...WRITE_SCOPES,
  ...IMAGE_SCOPES,
  ...SHARED_SCOPES,
  ...ADMIN_SCOPES,
  ...TEAM_FORM_SCOPES,
  ...FORM_DELETION_SCOPES,
  ...PAGE_SCOPES,
];

const openBrowser = consentFixture({ access: areas });

it.each(["en", "ar", "fr", "de", "es", "it"])(
  "shares only the ticked areas in %s",
  async (locale) => {
    const { context, cookie, server } = await openBrowser(locale, true);
    try {
      const scope = ["whoami", ...areas].join(" ");
      const request = authorizationRequest("ChatGPT", issuer, scope);
      const [name, value] = cookie.split("=") as [string, string];
      await context.addCookies([{ url: issuer, name, value, secure: true }]);
      const page = await context.newPage();
      await page.goto(request.url.href);
      const boxes = page.getByRole("group").getByRole("checkbox");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Space");
      expect(await boxes.first().isChecked()).toBe(false);

      await page.locator("summary").focus();
      await page.keyboard.press("Enter");
      expect(await boxes.count()).toBe(areas.length);
      for (const box of (await boxes.all()).slice(3)) expect(await box.isChecked()).toBe(false);
      await checkPage(page, locale);
      await page.locator('button[value="allow"]').click();
      await page.waitForURL((url) => url.origin + url.pathname === request.redirect_uri);
      const reply = await exchange(server.fetch, {
        client_id: request.client_id,
        redirect_uri: request.redirect_uri,
        grant_type: "authorization_code",
        code_verifier: request.verifier,
        code: new URL(page.url()).searchParams.get("code") ?? "",
      });
      expect(await reply.json()).toMatchObject({
        scope: "whoami projects:read notifications:read",
      });
    } finally {
      await context.close();
    }
  },
);
