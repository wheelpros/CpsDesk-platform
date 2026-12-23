import { CORE_SCOPES, WRITE_SCOPES } from "@cpsdesk/contracts";
import { expect, it } from "vitest";
import { authorizationRequest } from "../api/support/mcp/oauth/authorization";
import { issuer } from "../api/support/mcp/oauth/issuer";
import { exchange } from "../api/support/mcp/requests";
import { checkPage, consentFixture } from "./consent-fixture";

const areas = [...CORE_SCOPES, ...WRITE_SCOPES];
const openBrowser = consentFixture({ access: areas });
const rectOf = (selector: string) =>
  `(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; })()`;

for (const locale of ["en", "ar"]) {
  for (const phone of [false, true]) {
    it(`opens the changes, ticks one and allows in ${locale} on ${phone ? "phone" : "desktop"}`, async () => {
      const { context, cookie, server } = await openBrowser(locale, phone);
      try {
        const request = authorizationRequest("Claude", issuer, ["whoami", ...areas].join(" "));
        const [name, value] = cookie.split("=") as [string, string];
        await context.addCookies([{ url: issuer, name, value, secure: true }]);
        const page = await context.newPage();
        await page.goto(request.url.href);

        const changes = page.locator("details.changes");
        const change = changes.getByRole("checkbox", { includeHidden: true });
        expect(await changes.getAttribute("open")).toBeNull();
        expect(await change.count()).toBe(WRITE_SCOPES.length);
        expect(await change.first().isVisible()).toBe(false);
        if (phone) {
          const actions = (await page.evaluate(rectOf(".actions"))) as { bottom: number };
          expect(Math.round(actions.bottom)).toBe(780);
        }

        await page.locator("summary").focus();
        await page.keyboard.press("Enter");
        expect(await changes.getAttribute("open")).toBe("");
        await page.keyboard.press("Tab");
        await page.keyboard.press("Space");
        expect(await change.first().isChecked()).toBe(true);
        if (phone) {
          const focused = (await page.evaluate(rectOf("details input:focus"))) as {
            bottom: number;
          };
          const actions = (await page.evaluate(rectOf(".actions"))) as { top: number };
          expect(focused.bottom).toBeLessThanOrEqual(actions.top);
        }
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
        const ticked = CORE_SCOPES.filter((scope) => scope !== "announcements:read");
        expect(await reply.json()).toMatchObject({
          scope: ["whoami", ...ticked, WRITE_SCOPES[0]].join(" "),
        });
      } finally {
        await context.close();
      }
    });
  }
}
