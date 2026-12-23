import { chromium, type Browser, type Route } from "@playwright/test";
import { afterAll, beforeAll, expect, it } from "vitest";
import { clients, origin, resource, scopes } from "../src/oauth/profiles.js";
import { digest, nonce } from "../src/connections/vault.js";
import { fixture } from "./fixture.js";

const gateway = fixture();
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

/** Serves the gateway's own responses, so the browser applies its real headers and cookies. */
async function relay(route: Route) {
  const req = route.request();
  const url = new URL(req.url());
  const reply = await gateway().web.inject({
    method: req.method() as "GET" | "POST",
    url: url.pathname + url.search,
    headers: { ...(await req.allHeaders()), host: url.host },
    payload: req.postData() ?? undefined,
  });
  const headers = Object.fromEntries(
    Object.entries(reply.headers).map(([name, value]) => [name, [value].flat().join("\n")]),
  );
  return route.fulfill({ status: reply.statusCode, headers, body: reply.rawPayload });
}

it("takes a person from the company form to their portal", async () => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.route("https://alpha.example/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<title>Portal</title>" }),
    );
    await page.route(origin + "/**", relay);
    const params = new URLSearchParams({
      response_type: "code",
      resource,
      client_id: clients.claude.id,
      redirect_uri: clients.claude.redirect,
      code_challenge_method: "S256",
      code_challenge: digest(nonce()),
      scope: scopes.join(" "),
      state: "original",
    });
    await page.goto(origin + "/oauth/authorize?" + params);
    await page.locator("#company").fill("alpha.example");
    const [sent] = await Promise.all([
      page.waitForResponse((res) => res.url() === origin + "/oauth/company"),
      page.keyboard.press("Enter"),
    ]);
    expect(sent.request().headers()["origin"]).toBe(origin);
    expect(sent.status()).toBe(303);
    const destination = new URL(String(sent.headers()["location"]));
    expect(destination.origin + destination.pathname).toBe(
      "https://alpha.example/api/oauth/authorize",
    );
    expect(destination.searchParams.get("redirect_uri")).toBe(origin + "/oauth/callback/claude");
  } finally {
    await context.close();
  }
});
