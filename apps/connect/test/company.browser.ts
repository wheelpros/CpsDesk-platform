import { expect, it } from "vitest";
import { clients, origin, resource, scopes } from "../src/oauth/profiles.js";
import { digest, nonce } from "../src/connections/vault.js";
import { fixture } from "./fixture.js";
import { launch, relay } from "./browser.js";

const gateway = fixture();
const browser = launch();

it("takes a person from the company form to their portal", async () => {
  const context = await browser().newContext();
  try {
    const page = await context.newPage();
    await page.route("https://alpha.example/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<title>Portal</title>" }),
    );
    await page.route(origin + "/**", (route) => relay(gateway(), route));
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
