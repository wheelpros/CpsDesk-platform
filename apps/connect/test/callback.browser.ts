import { expect, it } from "vitest";
import { clients, origin } from "../src/oauth/profiles.js";
import { fixture } from "./fixture.js";
import { launch, relay } from "./browser.js";

const gateway = fixture();
const browser = launch();

it("returns to the app from a portal approval form that may only submit to the gateway", async () => {
  const { callback, headers } = await gateway().redirect("claude", "alpha.example");
  const [name, value] = headers.cookie.split(/=(.*)/);
  const context = await browser().newContext();
  try {
    await context.addCookies([{ name: name!, value: value!, url: origin }]);
    const page = await context.newPage();
    await page.route(origin + "/**", (route) => relay(gateway(), route));
    const fields = [...callback.searchParams]
      .map(([key, value]) => `<input type="hidden" name="${key}" value="${value}">`)
      .join("");
    await page.route("https://alpha.example/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        headers: { "content-security-policy": `form-action 'self' ${origin}` },
        body: `<form action="${origin + callback.pathname}">${fields}<button>Allow access</button></form>`,
      }),
    );
    const app = new URL(clients.claude.redirect);
    await page.route(app.origin + "/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<title>Claude</title>" }),
    );
    const blocked: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) blocked.push(message.text());
    });
    await page.goto("https://alpha.example/consent");
    await page.getByRole("button", { name: "Allow access" }).click();
    await page.waitForURL((url) => url.origin + url.pathname === clients.claude.redirect, {
      timeout: 10_000,
    });
    const back = new URL(page.url());
    expect(back.searchParams.get("code")).toBeTruthy();
    expect(back.searchParams.get("state")).toBe("original");
    expect(back.searchParams.get("iss")).toBe(origin);
    expect(blocked).toEqual([]);
  } finally {
    await context.close();
  }
});
